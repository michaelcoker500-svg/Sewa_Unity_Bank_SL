"""Document persistence, idempotent indexing and permission-filtered FTS5 search."""
import hashlib
import re
from sqlalchemy import and_, or_, select, text, table, column, func
from app.models.banking import Document, DocumentChunk, DocumentPermission, DocumentVersion
from app.documents.processing import text_hash
import time

def replace_chunks(db, version, result):
    # Caller holds BEGIN IMMEDIATE. Index and metadata change in the same transaction.
    db.execute(text('DELETE FROM document_search WHERE chunk_id IN (SELECT id FROM document_chunks WHERE version_id=:version)'),{'version':version.id})
    for row in db.scalars(select(DocumentChunk).where(DocumentChunk.version_id==version.id)).all():db.delete(row)
    db.flush()
    version.extracted_text=result.text
    version.text_sha256=text_hash(result.text)
    version.processing_status=result.status
    version.processing_error=result.error
    version.page_count=result.page_count
    version.processed_at=int(time.time())
    for chunk in result.chunks:
        row=DocumentChunk(version_id=version.id,sequence=chunk.sequence,page=chunk.page,page_end=chunk.page_end,
                          section_heading=chunk.heading,reference=chunk.reference,content=chunk.text,start=chunk.start,end=chunk.end)
        db.add(row);db.flush()
        db.execute(text('INSERT INTO document_search(chunk_id,content) VALUES (:id,:content)'),{'id':row.id,'content':chunk.heading+'\n'+chunk.text})

def scope_condition(identity):
    if identity and identity.role=='admin':return Document.classification.in_(['PUBLIC','CUSTOMER','STAFF','ADMIN'])
    scopes=['PUBLIC']
    if identity:scopes.append('CUSTOMER')
    if identity and identity.role=='staff':scopes.append('STAFF')
    permitted=Document.classification.in_(scopes)
    return permitted


def eligible_sources(db, identity):
    """Only answer-eligible versions; never count or reveal another scope's drafts."""
    return db.scalar(select(func.count()).select_from(DocumentVersion).join(Document).where(
        DocumentVersion.status == 'published', DocumentVersion.processing_status == 'ready',
        Document.archived.is_(False), Document.deleted_at.is_(None), Document.is_kyc.is_(False),
        Document.retrieval_enabled.is_(True), scope_condition(identity))) or 0

_QUERY_NOISE={
    'a','an','and','are','as','at','be','been','being','but','by','can','could','did','do','does','for','from',
    'give','has','have','how','i','in','is','it','me','my','no','not','of','on','or','please','show','tell','that','the','their',
    'about','doc','docs','them','there','this','to','using','was','what','when','where','which','who','why','will','with','would','you',
    'your','summarise','summarize','summary','explain','describe','discuss','detail','detailed','short','brief','sentence',
    'sentences','word','words','point','points','bullet','bank','banking','information','topic','unsupported','document',
    'documents','approved','approve','aprove','published','available','source','sources','all','every','each','list','library',
    'bankwise','sewa','unity','option','options','say','says','info','happens','during','stage','stages'
}

def query_terms(question):
    """Strip presentation instructions and retain the question's subject terms."""
    value=question.lower()
    value=re.sub(r'\bsub-[a-z]{2,}-\d{3}\b',' ',value)
    value=re.sub(r'\b(?:in|using|with|within)\s+(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:words?|sentences?|bullet\s+points?)\b',' ',value)
    value=re.sub(r'\b\d+[- ](?:word|sentence)\s+(?:answer|summary|response)\b',' ',value)
    tokens=re.findall(r'[^\W_]{2,}',value,re.UNICODE)
    result=[]
    for token in tokens:
        if token in _QUERY_NOISE or token.isdigit():continue
        token=re.sub(r'(accounts|charges|fees|policies|procedures|products|services)$',lambda m:m.group(1)[:-1],token)
        if token.endswith('ies') and len(token)>5:token=token[:-3]+'y'
        elif token.endswith('s') and len(token)>4 and token not in {'savings','business','news','analysis'}:token=token[:-1]
        if token not in result:result.append(token)
    return result[:10]

def _term_forms(term):
    forms={term}
    if len(term)>4 and term.endswith('y') and term[-2] not in 'aeiou':forms.add(term[:-1]+'ies')
    elif len(term)>3 and not term.endswith('s'):forms.add(term+'s')
    if term=='child':forms.add('children')
    return forms

def _term_matches(term,value):
    return any(re.search(r'(?<!\w)'+re.escape(form)+r'(?!\w)',value) for form in _term_forms(term))

def _inventory_request(question):
    q=question.lower()
    asks_docs=bool(re.search(r'\b(documents?|docs?|sources?|library)\b',q))
    approved=bool(re.search(r'\b(approved|approve|aprove|published)\b',q))
    return asks_docs and approved and bool(re.search(r'\b(list|which|what\s+are|show\s+me|name|all|every)\b',q))

def _named_document_overview(question, title):
    """Recognize a concise overview request that names a document title."""
    q=' '.join(re.findall(r'[a-z0-9]+',question.lower()))
    name=' '.join(re.findall(r'[a-z0-9]+',title.lower()))
    asks_overview=bool(re.search(r'\b(?:about|overview|summari[sz]e|describe|explain|what\s+is|what\s+does)\b',question,re.I))
    return asks_overview and len(name.split())>=3 and name in q

def is_document_inventory_request(question):
    return _inventory_request(question)

def _topic_mismatch(question, heading, content):
    q=question.lower();h=(heading or '').lower();c=content.lower()
    savings=bool(re.search(r'\bsavings?\b',q) and re.search(r'\baccounts?\b',q))
    current=bool(re.search(r'\bcurrent\s+accounts?\b|\bchecking\s+accounts?\b|\bchequing\s+accounts?\b',q))
    if savings:
        if re.search(r'\b(current|checking|chequing)\s+accounts?\b',h) and not re.search(r'\bsavings?\s+accounts?\b',h):return True
        if not (re.search(r'\bsavings?\s+accounts?\b',h) or re.search(r'\bsavings?\s+accounts?\b',c)):
            return True
    if current and re.search(r'\bsavings?\s+accounts?\b',h) and not re.search(r'\bcurrent\s+accounts?\b',h):return True
    if current and not re.search(r'\b(?:current|checking|chequing)\s+accounts?\b',h+' '+c):return True
    return False

def _search_expression(question):
    terms=query_terms(question)
    if not terms:return None
    # Add a phrase for likely multiword subjects, while retaining token search for
    # wording variations. Format instructions have already been removed.
    subject=' '.join(terms)
    alternatives=[]
    if len(subject.split())>=2:alternatives.append('"'+subject.replace('"','')+'"')
    alternatives.extend('"'+form.replace('"','""')+'"' for word in terms for form in _term_forms(word))
    return ' OR '.join(dict.fromkeys(alternatives)),terms

def retrieve(db, identity, question, limit=4):
    # An explicit document inventory request is the only query that intentionally
    # samples one chunk per document. Ordinary topical questions stay chunk-ranked.
    if _inventory_request(question):
        first_chunk=(select(DocumentChunk.version_id.label('version_id'),func.min(DocumentChunk.sequence).label('sequence'))
                     .group_by(DocumentChunk.version_id).subquery())
        return db.execute(select(DocumentChunk,DocumentVersion,Document)
            .select_from(DocumentChunk).join(DocumentVersion,DocumentVersion.id==DocumentChunk.version_id)
            .join(Document,Document.id==DocumentVersion.document_id)
            .join(first_chunk,and_(first_chunk.c.version_id==DocumentChunk.version_id,first_chunk.c.sequence==DocumentChunk.sequence))
            .where(DocumentVersion.status=='published',DocumentVersion.processing_status=='ready',Document.archived.is_(False),
                   Document.deleted_at.is_(None),Document.is_kyc.is_(False),Document.retrieval_enabled.is_(True),scope_condition(identity))
            .order_by(Document.title).limit(6)).all()
    parsed=_search_expression(question)
    if not parsed:return []
    expression,terms=parsed
    # A question that names a published document should use that document's
    # own purpose statement. PDF extraction often places this paragraph after
    # the contents pages, while the first indexed chunks contain headings only.
    accessible_documents=db.scalars(select(Document).join(
        DocumentVersion,DocumentVersion.document_id==Document.id).where(
        DocumentVersion.status=='published',
        DocumentVersion.processing_status=='ready',Document.archived.is_(False),
        Document.deleted_at.is_(None),Document.is_kyc.is_(False),
        Document.retrieval_enabled.is_(True),scope_condition(identity)).distinct()).all()
    published_documents=db.scalars(select(Document).join(
        DocumentVersion,DocumentVersion.document_id==Document.id).where(
        DocumentVersion.status=='published',DocumentVersion.processing_status=='ready',
        Document.archived.is_(False),Document.deleted_at.is_(None),Document.is_kyc.is_(False),
        Document.retrieval_enabled.is_(True)).distinct()).all()
    named_any=[document for document in published_documents if _named_document_overview(question,document.title)]
    named=[document for document in accessible_documents if _named_document_overview(question,document.title)]
    # Do not answer a named, inaccessible document request using incidental
    # references to that document in another audience's public material.
    if named_any and not named:return []
    if len(named)==1:
        target=named[0]
        purpose_rows=db.execute(select(DocumentChunk,DocumentVersion,Document)
            .join(DocumentVersion,DocumentVersion.id==DocumentChunk.version_id)
            .join(Document,Document.id==DocumentVersion.document_id)
            .where(Document.id==target.id,DocumentVersion.status=='published',
                   DocumentVersion.processing_status=='ready',Document.archived.is_(False),
                   Document.deleted_at.is_(None),Document.is_kyc.is_(False),
                   Document.retrieval_enabled.is_(True),scope_condition(identity))
            .order_by(DocumentChunk.sequence)).all()
        purpose=[row for row in purpose_rows if re.search(
            r'(?:^|\n)\s*Purpose\s+(?:This\s+(?:document|manual|handbook|schedule)|The\s+(?:purpose|document))\b',
            row[0].content,re.I)]
        if purpose:return purpose[:1]
        introductory=[row for row in purpose_rows if re.search(
            r'\b(introduction|overview|scope)\b',row[0].section_heading or '',re.I)
            and len(row[0].content.strip())>80]
        if introductory:return introductory[:2]
    # RLS-equivalent scope and publication conditions execute in SQL before any
    # text reaches the caller or an external model.
    search=table('document_search',column('chunk_id'),column('rank'))
    query=(select(DocumentChunk,DocumentVersion,Document,search.c.rank.label('search_rank')).select_from(DocumentChunk)
           .join(DocumentVersion,DocumentVersion.id==DocumentChunk.version_id).join(Document,Document.id==DocumentVersion.document_id)
           .join(search,search.c.chunk_id==DocumentChunk.id)
           .where(DocumentVersion.status=='published',DocumentVersion.processing_status=='ready',Document.archived.is_(False),
                  Document.deleted_at.is_(None),Document.is_kyc.is_(False),Document.retrieval_enabled.is_(True),scope_condition(identity),
                  text('document_search MATCH :query')).order_by(search.c.rank).limit(min(max(limit,1)*12,48)))
    comparative=bool(re.search(r'\b(highest|lowest|most|least|compare|comparison|all|every|each|differences?)\b',question,re.I))
    overview=bool(re.search(r'\b(?:tell\s+me\s+about|summari[sz]e|overview|describe)\b',question,re.I))
    result_limit=6 if comparative or overview else min(max(limit,1),4)
    per_document_limit=6 if overview or comparative else 2
    candidates=db.execute(query,{'query':expression}).all()
    focus_match=re.search(r'\b(?:about|regarding|concerning)\s+(?:the\s+)?(.+?)(?:[?.!]|$)',question,re.I)
    focus_terms=query_terms(focus_match.group(1)) if focus_match else []
    if len(focus_terms)>=2:
        focus_scores={chunk.id:sum(1 for word in focus_terms if word in set(query_terms(chunk.section_heading or ''))) for chunk,version,document,rank in candidates}
        best_focus=max(focus_scores.values(),default=0)
        if best_focus>=2 and best_focus/len(focus_terms)>=0.75:
            candidates=[row for row in candidates if focus_scores[row[0].id]==best_focus]
    if not comparative and re.search(r'\b(handbook|manual|guide|schedule|policy|reference)\b',question,re.I):
        title_terms={document.id:set(query_terms(document.title)) for _,_,document,_ in candidates}
        title_scores={document.id:sum(1 for word in terms if word in title_terms[document.id]) for _,_,document,_ in candidates}
        best_title_score=max(title_scores.values(),default=0)
        if best_title_score>=2 and best_title_score/len(terms)>=0.5:
            target_ids={document_id for document_id,score in title_scores.items() if score==best_title_score}
            named_overview=bool(re.search(r'\b(?:about|summari[sz]e|summary|overview|describe)\b',question,re.I)) and not (set(terms)-title_terms[next(iter(target_ids))])
            if named_overview:
                target_rows=db.execute(select(DocumentChunk,DocumentVersion,Document)
                    .join(DocumentVersion,DocumentVersion.id==DocumentChunk.version_id)
                    .join(Document,Document.id==DocumentVersion.document_id)
                    .where(Document.id.in_(target_ids),DocumentVersion.status=='published',DocumentVersion.processing_status=='ready',
                           Document.archived.is_(False),Document.deleted_at.is_(None),Document.is_kyc.is_(False),
                           Document.retrieval_enabled.is_(True),scope_condition(identity))
                    .order_by(Document.title,DocumentChunk.sequence)).all()
                preferred=[row for row in target_rows if re.search(r'\b(introduction|overview|purpose|scope)\b',row[0].section_heading or '',re.I)]
                overview_rows=[];seen_sections=set()
                for row in preferred:
                    heading=re.sub(r'^\s*\d+(?:\.\d+)*\s*[.)]?\s*','',row[0].section_heading or '').strip().lower()
                    if heading in {'purpose','scope','overview','introduction','references','training'}:continue
                    if heading and heading not in seen_sections:overview_rows.append(row);seen_sections.add(heading)
                if not overview_rows:
                    overview_rows=[row for row in target_rows if not re.search(r'\b(related documents|references|document control|revision history|table of contents)\b',(row[0].section_heading or '')+' '+row[0].content[:300],re.I)]
                if overview_rows:return overview_rows[:3]
            candidates=[row for row in candidates if row[2].id in target_ids]
    ranked=[]
    for chunk,version,document,fts_rank in candidates:
        heading=chunk.section_heading or chunk.reference or ''
        content=chunk.content or ''
        if _topic_mismatch(question,heading,content):continue
        haystack=(heading+' '+content).lower()
        hits=sum(1 for word in terms if _term_matches(word,haystack))
        if hits==0:continue
        if len(terms)>=2 and hits/len(terms)<0.66:continue
        heading_hits=sum(1 for word in terms if _term_matches(word,heading.lower()))
        # Topic heading relevance outweighs incidental mentions elsewhere.
        score=(heading_hits*4)+(hits/len(terms))-float(fts_rank)
        if overview and re.search(r'\bSUB-[A-Z]{2,}-\d{3}\b',heading):score+=8
        ranked.append((score,float(fts_rank),chunk,version,document))
    ranked.sort(key=lambda row:(-row[0],row[1],row[2].sequence))
    selected=[];per_document={};fingerprints=[];overview_product_codes=set()
    for score,fts_rank,chunk,version,document in ranked:
        product_code=re.search(r'\b(SUB-[A-Z]{2,}-\d{3})\b',chunk.section_heading or chunk.reference or '') if overview else None
        if product_code and product_code.group(1) in overview_product_codes:continue
        if per_document.get(document.id,0)>=per_document_limit:continue
        normalized=re.sub(r'\W+',' ',chunk.content.lower()).strip()
        words=normalized.split()
        shingles={tuple(words[i:i+5]) for i in range(max(1,len(words)-4))}
        if any(fp[0]==document.id and shingles and len(shingles & fp[1])/max(1,len(shingles|fp[1]))>=0.78 for fp in fingerprints):continue
        selected.append((chunk,version,document));per_document[document.id]=per_document.get(document.id,0)+1
        if product_code:overview_product_codes.add(product_code.group(1))
        fingerprints.append((document.id,shingles))
        if len(selected)>=result_limit:break
    if len(focus_terms)>=2 and selected and any(not relevant_extract([row],question) for row in selected):
        expanded=[row for row in selected if relevant_extract([row],question)]
        for chunk,version,document in selected:
            if relevant_extract([(chunk,version,document)],question):continue
            heading=chunk.section_heading
            if not heading:continue
            last_sequence=db.scalar(select(func.max(DocumentChunk.sequence)).where(
                DocumentChunk.version_id==version.id,DocumentChunk.section_heading==heading))
            if last_sequence is None:continue
            following=db.scalars(select(DocumentChunk).where(
                DocumentChunk.version_id==version.id,DocumentChunk.sequence>last_sequence)
                .order_by(DocumentChunk.sequence).limit(6)).all()
            for next_chunk in following:
                row=(next_chunk,version,document)
                if relevant_extract([row],question):expanded.append(row)
                if len(expanded)>=6:break
            if expanded:break
        if expanded:return expanded[:6]
    return selected

def relevant_extract(matches, question, max_chars=520):
    """Return a compact source passage, never a concatenation of whole chunks."""
    sentences=[]
    for chunk,version,document in matches:
        lines=[re.sub(r'\s+',' ',line).strip() for line in chunk.content.splitlines()]
        lines=[line for line in lines if line and not re.fullmatch(r'\d+\s*/\s*\d+',line)
               and not re.fullmatch(r'(?:\d+(?:\.\d+)*\s+)?(?:contents|references|related documents|purpose|scope)',line,re.I)]
        heading=(chunk.section_heading or chunk.reference or '').strip()
        if lines and heading:
            heading_body=re.sub(r'^\s*\d+(?:\.\d+)*\s*[.)]?\s*','',heading).strip()
            first_body=re.sub(r'^\s*\d+(?:\.\d+)*\s*[.)]?\s*','',lines[0]).strip()
            if re.sub(r'[^a-z0-9]+',' ',first_body.lower()).strip()==re.sub(r'[^a-z0-9]+',' ',heading_body.lower()).strip():
                if re.match(r'^\s*\d+\.\d+',heading):lines=lines[1:]
                elif re.match(r'^\s*\d+\.\s+',lines[0]):lines[0]=re.sub(r'^\s*\d+\.\s+','',lines[0],count=1)
        content=' '.join(lines)
        content=re.sub(r'\b\d+\s*/\s*\d+\b',' ',content)
        # For an explicit document-title overview, the title and the purpose
        # paragraph use different words. Rank that paragraph against its own
        # content rather than returning None for lack of title-word overlap.
        terms=query_terms(content) if _named_document_overview(question,document.title) else query_terms(question)
        for part in re.split(r'(?<=[.!?])\s+',content):
            clean=' '.join(part.split()).strip(' \t-')
            if len(clean)<25:continue
            clean_without_number=re.sub(r'^\s*\d+(?:\.\d+)*\s*[.)]?\s*','',clean)
            heading=re.sub(r'^\s*\d+(?:\.\d+)*\s*[.)]?\s*','',(chunk.section_heading or chunk.reference or '')).strip()
            if heading and re.sub(r'[^a-z0-9]+',' ',clean_without_number.lower()).strip()==re.sub(r'[^a-z0-9]+',' ',heading.lower()).strip():continue
            if clean_without_number and clean_without_number[0].islower():continue
            lowered=clean.lower()
            if re.search(r'\b(document control|revision history|related documents|table of contents)\b',lowered):continue
            if re.search(r'\bcurrent\s+accounts?\b',question,re.I) and re.search(r'\bsavings?\s+accounts?\b',lowered) and not re.search(r'\bcurrent\s+accounts?\b',lowered):continue
            if re.search(r'\bsavings?\s+accounts?\b',question,re.I) and re.search(r'\bcurrent\s+accounts?\b|\bcheques?\b|\bchequing\b',lowered) and not re.search(r'\bcompare|comparison|difference|versus|\bvs\b',question,re.I):continue
            overlap=sum(1 for word in terms if _term_matches(word,lowered))
            if overlap:sentences.append((overlap,clean))
    sentences.sort(key=lambda row:-row[0])
    picked=[]
    for _,sentence in sentences:
        if sentence in picked:continue
        candidate=' '.join(picked+[sentence])
        if len(candidate)>max_chars:
            if not picked:picked=[sentence[:max_chars].rsplit(' ',1)[0].rstrip('.,;:')+'...']
            break
        picked.append(sentence)
        if len(picked)>=2:break
    return 'Document extract: '+' '.join(picked) if picked else None


def citation(chunk,version,document):
    return dict(chunk_id=chunk.id,sequence=chunk.sequence,version_id=version.id,document_id=document.id,
                documentName=document.title,document_title=document.title,original_filename=version.filename,
                page=chunk.page,page_end=chunk.page_end,section=chunk.section_heading or chunk.reference,
                section_heading=chunk.section_heading,reference=chunk.reference,snippet=chunk.content,
                classification=document.classification,publication_status=version.status,version=version.version,
                processing_status=version.processing_status,text_sha256=version.text_sha256)

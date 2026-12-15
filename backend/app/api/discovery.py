"""Published public search and owner-scoped educational progress, no schema change."""
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import Field, StrictBool
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.auth import Input
from app.api.content import published_content
from app.api.documents import list_documents
from app.core.security import authenticated_user
from app.database.connection import get_db
from app.models.banking import AppSetting
from app.services.education import LESSONS, public_lesson
from app.services.publication import public_catalog, put_setting
from app.services.local import write_lock

router=APIRouter(prefix='/api',tags=['education and public search'])

@router.get('/education')
def lessons(q:str=Query(default='',max_length=100)):
    query=q.strip().casefold()
    return {'items':[public_lesson(row) for row in LESSONS if query in (row['title']+' '+row['body']).casefold()]}

@router.get('/education/progress')
def progress(identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    row=db.get(AppSetting,'education:'+identity.user_id)
    return row.value if row else {'saved':[],'completed':[]}

class LearningInput(Input):
    saved:StrictBool|None=None
    answer:int|None=Field(default=None,ge=0,le=2)

@router.put('/education/{lesson_id}/progress')
def save_progress(lesson_id:str,payload:LearningInput,identity=Depends(authenticated_user),db:Session=Depends(get_db)):
    lesson=next((row for row in LESSONS if row['id']==lesson_id),None)
    if not lesson:raise HTTPException(404,'Lesson not found.')
    write_lock(db,identity);row=db.get(AppSetting,'education:'+identity.user_id)
    values=dict(row.value) if row else {'saved':[],'completed':[]}
    saved=set(values['saved']);completed=set(values['completed'])
    if payload.saved is True:saved.add(lesson_id)
    if payload.saved is False:saved.discard(lesson_id)
    correct=None if payload.answer is None else payload.answer==lesson['answer']
    if correct:completed.add(lesson_id)
    values={'saved':sorted(saved),'completed':sorted(completed)}
    put_setting(db,'education:'+identity.user_id,values);db.commit()
    return {**values,'correct':correct}

@router.get('/search')
def search(q:str=Query(min_length=2,max_length=100),offset:int=Query(default=0,ge=0),limit:int=Query(default=20,ge=1,le=50),db:Session=Depends(get_db)):
    query=q.strip().casefold()
    if len(query)<2:raise HTTPException(422,'Enter at least two search characters.')
    candidates=[]
    for kind,path in [('product','/products/'),('fee','/fees')]:
        for row in public_catalog(db,kind):
            candidates.append(dict(id=row['id'],kind=kind,title=row.get('name',row.get('service','')),text=row.get('description',row.get('notes',''))+' '+row.get('fee',''),url=path+row['id'] if kind=='product' else path))
    for row in published_content(db)['items']:
        url='/faq' if row['kind']=='faq' else '/contact' if row['kind']=='contact' else '/announcements' if row['kind']=='announcement' else '/about'
        candidates.append(dict(id=row['id'],kind=row['kind'],title=row['title'],text=row['body'],url=url))
    for row in list_documents(db,None)['items']:
        candidates.append(dict(id=row['id'],kind='document',title=row['title'],text=row['description'],url='/public-documents'))
    for row in LESSONS:candidates.append(dict(id=row['id'],kind='education',title=row['title'],text=row['body'],url='/education#'+row['id']))
    result=[{**row,'text':row['text'][:350]} for row in candidates if query in (row['title']+' '+row['text']).casefold()]
    return {'items':result[offset:offset+limit],'total':len(result),'offset':offset,'limit':limit}

"""Administrator catalog drafts, explicit approval/publication and history."""
from datetime import date
from decimal import Decimal
from typing import Literal
from fastapi import APIRouter,Depends,HTTPException
from pydantic import Field,field_validator,model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.api.auth import Input
from app.core.security import require_admin
from app.database.connection import get_db
from app.models.banking import Product,Fee
from app.services.publication import save_catalog,catalog_action,serialize_catalog,history

router=APIRouter(prefix='/api/admin',tags=['catalog publication'])

class CatalogInput(Input):
    category:str=Field(min_length=1,max_length=80)
    published:Literal[False]=False
    expected_revision:int=Field(default=0,ge=0)
    effective_date:date|None=None
    expiry_date:date|None=None
    source_note:str=Field(default='',max_length=1000)

    @field_validator('category')
    @classmethod
    def nonblank(cls,value):
        if not value.strip():raise ValueError('Enter a value.')
        return value.strip()

class ProductInput(CatalogInput):
    name:str=Field(min_length=1,max_length=200)
    description:str=Field(min_length=1,max_length=3000)
    interestRate:str=Field(default='',max_length=100)
    minDeposit:str=Field(default='',max_length=100)
    benefits:str=Field(default='',max_length=3000)
    eligibility:str=Field(default='',max_length=3000)
    required_documents:str=Field(default='',max_length=3000)
    features:str=Field(default='',max_length=3000)
    terms_conditions:str=Field(default='',max_length=5000)
    faq:str=Field(default='',max_length=3000)
    image_url:str=Field(default='',max_length=300)
    related_document_ids:list[str]=Field(default_factory=list,max_length=30)
    related_fee_ids:list[str]=Field(default_factory=list,max_length=30)

    @field_validator('image_url')
    @classmethod
    def local_image(cls,value):
        if value and (not value.startswith('/assets/') or '..' in value or '\\' in value or '?' in value):raise ValueError('Use a local /assets/ image path.')
        return value

    @field_validator('name','description')
    @classmethod
    def nonblank_text(cls,value):
        if not value.strip():raise ValueError('Enter a value.')
        return value.strip()

class FeeInput(CatalogInput):
    service:str=Field(min_length=1,max_length=200)
    fee:str=Field(default='',max_length=200)
    notes:str=Field(default='',max_length=3000)
    description:str=Field(default='',max_length=3000)
    conditions:str=Field(default='',max_length=3000)
    charge_type:Literal['text','fixed','percentage','conditional']='text'
    amount:Decimal|None=Field(default=None,ge=0,le=1000000000000,max_digits=16,decimal_places=2,allow_inf_nan=False)
    percentage:Decimal|None=Field(default=None,ge=0,le=100,max_digits=7,decimal_places=4,allow_inf_nan=False)
    currency:Literal['SLE']='SLE'

    @field_validator('service')
    @classmethod
    def nonblank_service(cls,value):
        if not value.strip():raise ValueError('Enter a service name.')
        return value.strip()

    @model_validator(mode='after')
    def consistent_charge(self):
        if self.amount is not None and self.percentage is not None:raise ValueError('Choose an amount or percentage, not both.')
        if self.charge_type=='fixed' and self.percentage is not None:raise ValueError('A fixed charge cannot specify a percentage.')
        if self.charge_type=='percentage' and self.amount is not None:raise ValueError('A percentage charge cannot specify a fixed amount.')
        if self.charge_type in ('text','conditional') and not (self.fee.strip() or self.conditions.strip()):raise ValueError('Describe the verified charge or conditions.')
        return self

class PublicationAction(Input):
    action:Literal['approve','publish','unpublish','archive']
    expected_revision:int=Field(ge=0)
    notes:str=Field(default='',max_length=2000)

@router.get('/products')
def products(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[serialize_catalog(db,'product',row,True) for row in db.scalars(select(Product))]}

@router.get('/fees')
def fees(identity=Depends(require_admin),db:Session=Depends(get_db)):
    return {'items':[serialize_catalog(db,'fee',row,True) for row in db.scalars(select(Fee))]}

@router.post('/products',status_code=201)
def create_product(payload:ProductInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return save_catalog(db,identity,'product',payload)

@router.patch('/products/{item_id}')
def edit_product(item_id:str,payload:ProductInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return save_catalog(db,identity,'product',payload,item_id)

@router.post('/fees',status_code=201)
def create_fee(payload:FeeInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return save_catalog(db,identity,'fee',payload)

@router.patch('/fees/{item_id}')
def edit_fee(item_id:str,payload:FeeInput,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return save_catalog(db,identity,'fee',payload,item_id)

@router.post('/products/{item_id}/publication')
def product_publication(item_id:str,payload:PublicationAction,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return catalog_action(db,identity,'product',item_id,payload)

@router.post('/fees/{item_id}/publication')
def fee_publication(item_id:str,payload:PublicationAction,identity=Depends(require_admin),db:Session=Depends(get_db)):
    return catalog_action(db,identity,'fee',item_id,payload)

@router.get('/products/{item_id}/history')
def product_history(item_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):return history(db,'product',item_id)

@router.get('/fees/{item_id}/history')
def fee_history(item_id:str,identity=Depends(require_admin),db:Session=Depends(get_db)):return history(db,'fee',item_id)

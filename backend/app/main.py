"""FastAPI owns authentication, authorization, SQLite and private file access."""
from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, OperationalError
from app.core.config import settings
from app.core.security import COOKIE
from app.database.connection import engine
from app.database.initialize import initialize_database
from app.api.auth import router as auth_router
from app.api.routes import router as api_router
from app.api.workspace import router as workspace_router
from app.api.administration import router as admin_router
from app.api.documents import router as document_router
from app.api.content import router as content_router
from app.api.contact import router as contact_router
from app.api.catalog import router as catalog_router
logger=logging.getLogger(__name__)
@asynccontextmanager
async def lifespan(_app):
    initialize_database()
    yield
app=FastAPI(title=settings.app_name,lifespan=lifespan)
def configured_origins(deployment_environment,frontend_origin):
    if deployment_environment=='production':return [frontend_origin]
    return list(dict.fromkeys([frontend_origin,'http://127.0.0.1:5173','http://localhost:5173']))
origins=configured_origins(settings.deployment_environment,settings.frontend_origin)
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=True,
                   allow_methods=['GET','POST','PATCH','PUT','DELETE','OPTIONS'],
                   allow_headers=['Content-Type','X-Requested-With'])
@app.middleware('http')
async def protect_browser_requests(request:Request,call_next):
    if request.method not in ('GET','HEAD','OPTIONS'):
        origin=request.headers.get('origin')
        if origin and origin not in origins:return JSONResponse(status_code=403,content={'detail':'Unapproved request origin.'})
        if request.cookies.get(COOKIE) and request.headers.get('x-requested-with')!='BankWise':
            return JSONResponse(status_code=403,content={'detail':'Request verification required.'})
    response=await call_next(request)
    response.headers['X-Content-Type-Options']='nosniff'
    if request.url.path.startswith('/api/'):response.headers['Cache-Control']='no-store'
    return response
@app.exception_handler(RequestValidationError)
async def validation_error(_request,error):
    return JSONResponse(status_code=422,content={'detail':[{'loc':list(item['loc']),'msg':item['msg'],'type':item['type']} for item in error.errors()]})
@app.exception_handler(IntegrityError)
async def integrity_error(_request,_error):
    return JSONResponse(status_code=409,content={'detail':'The operation conflicted with stored data. Reload before retrying.'})
@app.exception_handler(OperationalError)
async def database_error(_request,error):
    logger.warning('Local database operation unavailable (%s)',type(error).__name__)
    return JSONResponse(status_code=503,content={'detail':'Local database unavailable. Check file access and retry.'})
for router in (auth_router,api_router,workspace_router,admin_router,document_router,content_router,contact_router,catalog_router):app.include_router(router)
@app.get('/')
def homepage():return {'name':settings.app_name,'database':'sqlite','educational_simulation':True}
@app.get('/api/health')
def health_check():
    try:
        with engine.connect() as connection:connection.execute(text('SELECT 1'))
    except Exception as error:
        logger.warning('Local database health unavailable (%s)',type(error).__name__)
        return JSONResponse(status_code=503,content={'status':'unhealthy','database':'disconnected','detail':'Local database unavailable.'})
    return {'status':'healthy','service':'healthy','database':'connected','database_type':'sqlite','educational_simulation':True}

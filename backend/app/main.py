from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .routers.knowledge import router as knowledge_router
from .routers.mistakes import router as mistakes_router
from .routers.plot import router as plot_router

app = FastAPI(title="Math Workbench API")
app.include_router(plot_router, prefix="/api/v1")
app.include_router(knowledge_router, prefix="/api/v1")
app.include_router(mistakes_router, prefix="/api/v1")


@app.exception_handler(RequestValidationError)
async def invalid_request(_request: Request, exc: RequestValidationError) -> JSONResponse:
    error = exc.errors()[0]
    location = ".".join(str(part) for part in error["loc"])
    return JSONResponse(status_code=422, content={"detail": f"{location}: {error['msg']}"})

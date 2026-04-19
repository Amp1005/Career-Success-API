from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import predict

app = FastAPI(
    title="Placement Risk Modeling API",
    description="""
## AI-powered Placement Risk API for Education Lenders

### Endpoints at a glance

| Endpoint | Who uses it | Purpose |
|---|---|---|
| `POST /api/v1/predict` | General | Single student placement risk |
| `POST /api/v1/lender/predict` | Lenders | Single loan — placement + EMI risk + alerts |
| `POST /api/v1/lender/batch` | Lenders | Up to 500 loans in one call |
| `POST /api/v1/lender/portfolio/summary` | Lenders | Portfolio KPIs and health score |
""",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict.router, prefix="/api/v1", tags=["Placement Risk"])


@app.get("/", tags=["Status"])
def root():
    return {"message": "Placement Risk Modeling API v2 is running."}

@app.get("/health", tags=["Status"])
def health():
    return {"status": "ok"}
"""Application configuration loaded from environment variables."""
from __future__ import annotations

import os
from dataclasses import dataclass
from typing import List


@dataclass
class Settings:
    app_name: str = "ChurnGuard AI API"
    app_version: str = "1.0.0"
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./churnguard.db")
    low_risk_threshold: float = float(os.getenv("LOW_RISK_THRESHOLD", "0.30"))
    high_risk_threshold: float = float(os.getenv("HIGH_RISK_THRESHOLD", "0.60"))
    cors_origins_raw: str = os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    )
    data_path: str = os.getenv("DATA_PATH", "data/WA_Fn-UseC_-Telco-Customer-Churn.csv")
    model_dir: str = os.getenv("MODEL_DIR", "ml/models")
    max_upload_size_mb: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
    max_batch_rows: int = int(os.getenv("MAX_BATCH_ROWS", "5000"))

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]


settings = Settings()

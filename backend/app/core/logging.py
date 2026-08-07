import json
import logging
import sys
from loguru import logger
from app.core.config import settings


class InterceptHandler(logging.Handler):
    """
    Default handler from python logging to loguru.
    See: https://loguru.readthedocs.io/en/stable/resources/recipes.html#integrating-with-redirection-of-records-from-standard-logging
    """
    def emit(self, record: logging.LogRecord) -> None:
        # Get corresponding Loguru level if it exists
        try:
            level = logger.level(record.levelname).name
        except ValueError:
            level = record.levelno

        # Find caller from where originated the logged message
        frame, depth = logging.currentframe(), 2
        while frame and frame.f_code.co_filename == logging.__file__:
            frame = frame.f_back
            depth += 1

        logger.opt(depth=depth, exception=record.exc_info).log(
            level, record.getMessage()
        )


def setup_logging() -> None:
    # Disable duplicate standard loggers
    logging.root.handlers = []
    
    # Setup interception handler
    intercept_handler = InterceptHandler()
    
    # Configure root logger
    logging.root.setLevel(logging.INFO)
    logging.root.addHandler(intercept_handler)

    # Intercept specific library loggers and silence standard outputs
    loggers = (
        "uvicorn",
        "uvicorn.error",
        "uvicorn.access",
        "sqlalchemy.engine",
        "alembic",
        "httpx",
        "httpcore",
        "urllib3",
    )
    for logger_name in loggers:
        logging_logger = logging.getLogger(logger_name)
        logging_logger.handlers = [intercept_handler]
        logging_logger.setLevel(logging.WARNING)
        logging_logger.propagate = False

    # Set custom formats depending on environment
    if settings.ENVIRONMENT == "production":
        # Structured JSON output for centralized log aggregators (e.g. Datadog, ELK)
        def json_sink(message):
            record = message.record
            extra = record.get("extra", {})
            
            # Helper to convert to string safely
            def to_str(val):
                if val is None or val == "N/A":
                    return None
                return str(val)
                
            log_data = {
                "timestamp": record["time"].isoformat(),
                "level": record["level"].name,
                "message": record["message"],
                "request_id": to_str(extra.get("request_id")),
                "tenant_id": to_str(extra.get("tenant_id")),
                "user_id": to_str(extra.get("user_id")),
                "endpoint": to_str(extra.get("endpoint")),
                "execution_time_ms": extra.get("execution_time_ms"),
                "status_code": extra.get("status_code"),
                "logger": record["name"],
                "function": record["function"],
                "line": record["line"]
            }
            
            if record["exception"]:
                log_data["exception"] = {
                    "type": record["exception"].type.__name__ if record["exception"].type else None,
                    "value": str(record["exception"].value),
                }
                
            sys.stdout.write(json.dumps(log_data) + "\n")
            sys.stdout.flush()

        logger.configure(
            handlers=[
                {
                    "sink": json_sink,
                    "level": "INFO",
                }
            ]
        )
    else:
        # Readable, colored output for local development
        logger.configure(
            handlers=[
                {
                    "sink": sys.stdout,
                    "format": "<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
                    "level": "DEBUG",
                }
            ]
        )

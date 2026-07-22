from sqlalchemy import insert
from sqlalchemy.dialects import postgresql
from app.models.alert import Alert
from app.models.enums import AlertStatus, AlertType, AlertSeverity

stmt = insert(Alert).values(status=AlertStatus.OPEN, alert_type=AlertType.OUT_OF_STOCK, severity=AlertSeverity.HIGH)
compiled = stmt.compile(dialect=postgresql.dialect())
print(compiled.params)

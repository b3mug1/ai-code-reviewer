"""Create a local .env with unique credentials without printing secret values."""

from pathlib import Path
import secrets


root = Path(__file__).resolve().parent.parent
target = root / ".env"
if target.exists():
    raise SystemExit(".env already exists; keeping its current credentials")

template = (root / ".env.example").read_text(encoding="utf-8")
values = {
    "SECRET_KEY": secrets.token_urlsafe(64),
    "POSTGRES_PASSWORD": secrets.token_hex(24),
    "REDIS_PASSWORD": secrets.token_hex(24),
    "RABBITMQ_PASSWORD": secrets.token_hex(24),
}
values["DATABASE_URL"] = (
    f"postgresql+asyncpg://reviewer:{values['POSTGRES_PASSWORD']}@localhost:15432/ai_reviewer"
)
values["REDIS_URL"] = f"redis://:{values['REDIS_PASSWORD']}@localhost:16379/0"
values["CELERY_BROKER_URL"] = (
    f"amqp://reviewer:{values['RABBITMQ_PASSWORD']}@localhost:15673/"
)
values["CELERY_RESULT_BACKEND"] = (
    f"redis://:{values['REDIS_PASSWORD']}@localhost:16379/1"
)

lines = []
for line in template.splitlines():
    key, separator, _value = line.partition("=")
    if separator and key in values:
        line = f"{key}={values[key]}"
    lines.append(line)

target.write_text("\n".join(lines) + "\n", encoding="utf-8")
try:
    target.chmod(0o600)
except OSError:
    pass
print("Created .env with unique local credentials. Add TOKENHARBOR_API_KEY before AI reviews.")

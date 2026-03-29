import sys
from pathlib import Path
from loguru import logger as _logger

from config.settings import settings

# 기본 핸들러 제거
_logger.remove()

# 콘솔 출력
_logger.add(
    sys.stderr,
    level=settings.log_level,
    format="<green>{time:HH:mm:ss}</green> | <level>{level:^8}</level> | <cyan>{name}</cyan> - {message}",
)

# 파일 출력
log_path = Path(settings.log_file)
log_path.parent.mkdir(parents=True, exist_ok=True)

_logger.add(
    str(log_path),
    level=settings.log_level,
    format="{time:YYYY-MM-DD HH:mm:ss} | {level:^8} | {name}:{function}:{line} - {message}",
    rotation="10 MB",
    retention="7 days",
    encoding="utf-8",
)

logger = _logger

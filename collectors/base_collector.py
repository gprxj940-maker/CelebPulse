from abc import ABC, abstractmethod
from typing import Dict, List
import requests
from utils.logger import logger


class BaseCollector(ABC):
    """수집기 추상 클래스"""

    def __init__(self, name: str):
        self.name = name
        self.session = requests.Session()
        self.session.headers.update({
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        })

    @abstractmethod
    def fetch(self) -> List[Dict]:
        """데이터 수집 (서브클래스에서 구현)"""
        ...

    def safe_fetch(self) -> List[Dict]:
        """예외 처리 포함 수집"""
        try:
            result = self.fetch()
            logger.info(f"[{self.name}] 수집 완료: {len(result)}건")
            return result
        except Exception as e:
            logger.error(f"[{self.name}] 수집 실패: {e}")
            return []

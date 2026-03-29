import asyncio
from typing import Dict, List
from config.settings import settings
from utils.logger import logger


class TelegramNotifier:
    """Telegram 알림 발송"""

    def __init__(self):
        self.enabled = settings.has_telegram()
        self.bot = None
        if self.enabled:
            try:
                from telegram import Bot
                self.bot = Bot(token=settings.telegram_bot_token)
            except ImportError:
                logger.warning("python-telegram-bot 미설치")
                self.enabled = False

    def _send_sync(self, text: str):
        """동기 방식으로 메시지 전송"""
        if not self.enabled or not self.bot:
            logger.debug(f"[Telegram 미활성] {text[:50]}...")
            return

        async def _send():
            await self.bot.send_message(
                chat_id=settings.telegram_chat_id,
                text=text,
                parse_mode="HTML",
            )

        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                asyncio.ensure_future(_send())
            else:
                loop.run_until_complete(_send())
        except RuntimeError:
            asyncio.run(_send())
        except Exception as e:
            logger.error(f"Telegram 전송 실패: {e}")

    def notify_surge(self, issues: List[Dict]):
        """급상승 이슈 알림"""
        if not issues:
            return

        lines = ["<b>CelebPulse 급상승 감지!</b>\n"]
        for issue in issues[:10]:
            severity_icon = {
                "critical": "🔴",
                "high": "🟠",
                "medium": "🟡",
                "low": "🔵",
            }.get(issue.get("severity", ""), "⚪")

            keyword = issue.get("keyword", "")
            detail = issue.get("detail", {})
            appearances = detail.get("appearances", 0)
            rank = detail.get("rank", "-")

            lines.append(
                f"{severity_icon} <b>{keyword}</b> "
                f"(순위 {rank}위, {appearances}개 포털)"
            )

        self._send_sync("\n".join(lines))
        logger.info(f"급상승 알림 발송: {len(issues)}건")

    def notify_daily_report(self, top_keywords: List[Dict], total_articles: int):
        """일일 리포트"""
        lines = [
            "<b>CelebPulse 일일 리포트</b>\n",
            f"총 수집 기사: {total_articles}건\n",
            "<b>TOP 10 키워드:</b>",
        ]
        for i, kw in enumerate(top_keywords[:10], 1):
            lines.append(f"  {i}. {kw.get('keyword', '')} (점수: {kw.get('score', 0)})")

        self._send_sync("\n".join(lines))

    def notify_error(self, error_msg: str):
        """에러 알림"""
        self._send_sync(f"⚠️ <b>CelebPulse 오류</b>\n\n{error_msg}")

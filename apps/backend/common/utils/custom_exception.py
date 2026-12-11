from typing import Any

from common.constants.MessageConstant import MessageConstant


class CustomException(Exception):
    """Business error carrying a MessageConstant. Converted to the standard envelope by main.py."""

    def __init__(self, message_constant: MessageConstant, *params: Any) -> None:
        self.message_constant = message_constant
        self.params = params
        super().__init__(self.message)

    @property
    def message(self) -> str:
        template = self.message_constant.message
        return template.format(*self.params) if self.params else template

    @property
    def status_code(self) -> int:
        return self.message_constant.code

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class PageInfo(CamelModel):
    limit: int
    offset: int
    has_next_page: bool
    has_previous_page: bool


class PaginatedResponse[T](CamelModel):
    nodes: list[T]
    count: int
    page_info: PageInfo


class HealthResponse(CamelModel):
    status: Literal["ok", "error"]
    database: Literal["up", "down"]
    timestamp: datetime

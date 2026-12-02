from starlette.responses import JSONResponse


class BodyLimit:
    """Bound payload size before JSON decoding or multipart spooling, including chunked bodies."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] not in {
            "POST",
            "PATCH",
            "PUT",
            "DELETE",
        }:
            return await self.app(scope, receive, send)
        limit = (
            4 * 1024 * 1024 + 65536
            if scope["path"].endswith("/voice/transcribe")
            else 512 * 1024
        )
        length = dict(scope.get("headers", [])).get(b"content-length")
        rejected = JSONResponse({"detail": "Request body exceeds the size limit"}, 413)
        if length and (not length.isdigit() or int(length) > limit):
            return await rejected(scope, receive, send)
        buffer = bytearray()
        while True:
            event = await receive()
            if event["type"] != "http.request":
                return
            chunk = event.get("body", b"")
            if len(buffer) + len(chunk) > limit:
                return await rejected(scope, receive, send)
            buffer.extend(chunk)
            if not event.get("more_body"):
                break
        sent = False

        async def bounded_receive():
            nonlocal sent
            if not sent:
                sent = True
                return {
                    "type": "http.request",
                    "body": bytes(buffer),
                    "more_body": False,
                }
            return await receive()

        return await self.app(scope, bounded_receive, send)

from mcp.jsonrpc import JsonRpcNotification, JsonRpcRequest


def test_jsonrpc_request_shape() -> None:
    request = JsonRpcRequest(id=1, method="tools/list")

    assert request.as_dict() == {"jsonrpc": "2.0", "id": 1, "method": "tools/list"}


def test_jsonrpc_notification_has_no_id() -> None:
    notification = JsonRpcNotification(method="notifications/initialized")

    assert "id" not in notification.as_dict()

def test_strava_connect_redirect(client):
    response = client.get("/api/strava/connect", follow_redirects=False)
    assert response.status_code == 307
    assert "strava.com/oauth/authorize" in response.headers["location"]


def test_strava_sync_sin_token(client):
    response = client.post("/api/strava/sync")
    assert response.status_code == 200
    data = response.json()
    assert "actividades" in data or "error" in data

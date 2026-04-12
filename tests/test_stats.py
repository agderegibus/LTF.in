from datetime import date


def test_stats_today_vacio(client):
    response = client.get("/api/stats/today")
    assert response.status_code == 200
    data = response.json()
    assert data["score_total"] == 0  # Empty day = 0 (finanzas returns 0 with no entries)
    assert "scores_por_categoria" in data
    assert "streaks" in data
    assert "entries_hoy" in data


def test_stats_today_con_entries(client):
    client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "gym_running", "tipo": "running", "datos": {"km": 5}, "fuente": "skill"},
            {"categoria": "madrugar", "tipo": "hora", "datos": {"hora": "06:50"}, "fuente": "skill"},
        ]
    })
    response = client.get("/api/stats/today")
    data = response.json()
    assert data["scores_por_categoria"]["gym_running"] == 20
    assert data["scores_por_categoria"]["madrugar"] == 20
    assert data["score_total"] >= 40


def test_stats_week(client):
    response = client.get("/api/stats/week")
    assert response.status_code == 200
    data = response.json()
    assert "dias" in data
    assert "promedio" in data
    assert "nivel" in data


def test_stats_achievements_vacio(client):
    response = client.get("/api/stats/achievements")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)

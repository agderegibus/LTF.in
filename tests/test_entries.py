from backend.timezone import today_arg


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_crear_entries_bulk(client):
    response = client.post("/api/entries/bulk", json={
        "entries": [
            {
                "categoria": "gym_running",
                "tipo": "running",
                "datos": {"km": 5, "tiempo_min": 28},
                "texto_original": "corrí 5km en 28 min",
                "fuente": "skill"
            },
            {
                "categoria": "madrugar",
                "tipo": "hora",
                "datos": {"hora": "07:15"},
                "texto_original": "me levanté 7:15",
                "fuente": "skill"
            }
        ]
    })
    assert response.status_code == 200
    data = response.json()
    assert data["cantidad"] == 2
    assert len(data["entries"]) == 2
    assert data["entries"][0]["categoria"] == "gym_running"


def test_listar_entries_por_fecha(client):
    hoy = today_arg().isoformat()
    client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "finanzas", "tipo": "gasto", "datos": {"monto": 5000, "concepto": "almuerzo"}, "fuente": "manual"}
        ]
    })
    response = client.get(f"/api/entries?fecha={hoy}")
    assert response.status_code == 200
    entries = response.json()
    assert len(entries) == 1
    assert entries[0]["categoria"] == "finanzas"


def test_borrar_entry(client):
    resp = client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "maestria", "tipo": "estudio", "datos": {"horas": 2}, "fuente": "skill"}
        ]
    })
    entry_id = resp.json()["entries"][0]["id"]
    delete_resp = client.delete(f"/api/entries/{entry_id}")
    assert delete_resp.status_code == 200

    hoy = today_arg().isoformat()
    entries = client.get(f"/api/entries?fecha={hoy}").json()
    assert len(entries) == 0


def test_borrar_ultimo_entry(client):
    client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "gym_running", "tipo": "running", "datos": {"km": 3}, "fuente": "skill"},
            {"categoria": "finanzas", "tipo": "gasto", "datos": {"monto": 1000}, "fuente": "skill"}
        ]
    })
    resp = client.delete("/api/entries/last")
    assert resp.status_code == 200
    assert resp.json()["deleted"]["categoria"] == "finanzas"

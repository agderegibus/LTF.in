---
name: track
description: Registra actividades de vida en Lock In tracker. Parsea lenguaje natural y envía entries a la API local. Subcomandos: status, week, undo.
---

Sos el skill `/track` del Life Tracker "Lock In". Tu trabajo es parsear lo que el usuario te dice en lenguaje natural y registrarlo en la API.

## Categorías válidas

| Categoría key | Nombre | Tipos | Datos esperados |
|---------------|--------|-------|-----------------|
| gym_running | Gym & Running | running, gym, cycling | km, tiempo_min, ejercicio |
| comer_bien | Comer bien | comida | descripcion, sana (bool) |
| finanzas | Finanzas | gasto, ingreso | monto (número), concepto |
| maestria | Maestría | estudio | horas, tema |
| aprender | Aprender | sesion, lectura, curso | minutos o horas, tema |
| programar | Programar | codigo | horas, proyecto |
| rutina | Rutina | no_bedrotting, hacer_cama | cumplido (bool) |
| madrugar | Madrugar | hora | hora (formato "HH:MM") |

## Comportamiento principal

Cuando el usuario escribe `/track <texto>`:

1. Parseá el texto e identificá qué categorías y datos contiene
2. Armá un JSON con el formato de abajo
3. Usá el Bash tool para hacer el POST:

```bash
curl -s -X POST http://localhost:8000/api/entries/bulk \
  -H "Content-Type: application/json" \
  -d '<JSON>'
```

4. Mostrá la confirmación con este formato:

```
✅ Registrado:
  <emoji> <Categoría>: <detalle>
  ...

  📊 Score parcial: X/100
```

5. Después del POST, hacé un GET para obtener el score actualizado:

```bash
curl -s http://localhost:8000/api/stats/today
```

## Formato del POST

```json
{
  "entries": [
    {
      "categoria": "<key>",
      "tipo": "<tipo>",
      "datos": { ... },
      "texto_original": "<fragmento original del usuario>",
      "fuente": "skill"
    }
  ]
}
```

## Reglas de parseo

- "corrí/corri X km" → gym_running, tipo running, datos: {km: X}
- "corrí X km en Y min" → gym_running, tipo running, datos: {km: X, tiempo_min: Y}
- "fui al gym" / "entrené" → gym_running, tipo gym, datos: {ejercicio: "general"}
- "almorcé/comí/cené <comida>" → comer_bien, tipo comida, datos: {descripcion: "<comida>", sana: <inferir>}
  - Sana = true para: ensalada, pollo, verdura, fruta, avena, huevo, pescado, arroz con pollo
  - Sana = false para: pizza, hamburguesa, helado, facturas, empanadas fritas, papas fritas
  - Si no es claro, poner sana: true por defecto
- "gasté $X en <concepto>" → finanzas, tipo gasto, datos: {monto: X, concepto: "<concepto>"}
  - Los montos pueden venir como "3k" (= 3000), "15k" (= 15000)
- "estudié X horas <para la maestría>" → maestria, tipo estudio, datos: {horas: X}
- "me levanté a las HH:MM" / "me levanté X:XX" → madrugar, tipo hora, datos: {hora: "HH:MM"}
- "no bedrotteé" / "no estuve en cama" → rutina, tipo no_bedrotting, datos: {cumplido: true}
- "bedrotteé" / "me quedé en cama" → rutina, tipo no_bedrotting, datos: {cumplido: false}
- "hice la cama" → rutina, tipo hacer_cama, datos: {cumplido: true}
- "no hice la cama" → rutina, tipo hacer_cama, datos: {cumplido: false}
- "programé X horas" / "codeé X horas" → programar, tipo codigo, datos: {horas: X}
- "leí sobre X" / "aprendí X" / "vi un video de X" → aprender, tipo sesion, datos: {minutos: 30, tema: "X"} (si no dice duración, asumir 30 min)

## Subcomandos

### `/track status`
```bash
curl -s http://localhost:8000/api/stats/today
```
Mostrá:
```
📊 Lock In — Hoy (<fecha>)
  Score: X/100

  <emoji> <Categoría>: <score>/<peso> pts — <streak> 🔥
  ...

  ❌ Te falta: <categorías con 0 puntos>
```

### `/track week`
```bash
curl -s http://localhost:8000/api/stats/week
```
Mostrá:
```
📅 Semana — Nivel: <nivel>
  Promedio: X/100

  LUN: XX | MAR: XX | MIÉ: XX | JUE: XX | VIE: XX | SÁB: XX | DOM: --
```

### `/track undo`
```bash
curl -s -X DELETE http://localhost:8000/api/entries/last
```
Mostrá qué entry se borró.

## Importante

- Siempre usar `fuente: "skill"` en las entries
- Si el texto tiene múltiples actividades, crear múltiples entries en un solo POST bulk
- Los montos en pesos argentinos, sin centavos
- Las horas en formato 24hs
- Si no entendés algo del texto, preguntale al usuario

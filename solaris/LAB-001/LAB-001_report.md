# LAB-001 — Solaris USD Variant Laboratory

## Сцена

Собрана и сохранена в Houdini Solaris / LOPs, Houdini 21.0.729; рендеры выполнены Karma CPU через USD Render ROP (`BRAY_HdKarma`).

```text
/World
├── Asset [variant set: look = ceramic | metal | emissive; default: ceramic]
│   └── Geometry (один общий UsdGeomSphere)
├── Camera
│   └── MainCamera
├── Lights
│   ├── Environment
│   └── Key
└── Looks
    ├── ceramic (MaterialX)
    ├── metal (MaterialX)
    └── emissive (MaterialX)
```

USD API подтвердил на `/World/Asset` набор `look` с тремя требуемыми вариантами и выбором по умолчанию `ceramic`. Для каждого варианта geometry prim остаётся `/World/Asset/Geometry`, тип — `Sphere`; меняется только material binding: `/World/Looks/ceramic`, `/World/Looks/metal` или `/World/Looks/emissive`. `ComputeBoundMaterial()` разрешил ожидаемый материал во всех трёх случаях. Вариантный Stage содержит одну геометрическую примитиву и одно её определение в root layer. Все три материала используют MaterialX `ND_standard_surface_surfaceshader`.

## Рендеры и настройки

Общие проверенные настройки: камера `/World/Camera/MainCamera`, 960×540 (16:9), Karma CPU, 16 samples per pixel, output transform `sRGB - Texture`. Параметры трёх Karma Render Settings совпадают; для камеры — focal length 35 mm, Z = 8.5. Все PNG проверены как 960×540 и осмотрены: объект целиком в кадре, варианты визуально различимы; у emissive заметно свечение. Houdini Non-Commercial оставляет watermark.

| Вариант | Karma render | EXR | PNG |
|---|---:|---:|---:|
| ceramic | 3.920 s | 429,619 B | 566,564 B |
| metal | 3.595 s | 514,340 B | 664,501 B |
| emissive | 3.068 s | 362,360 B | 329,122 B |

## Сравнение с тремя отдельными ассетами

Сравнивались standalone USD stages одинакового состава по камере, свету и материалам: вариантный Stage и Stage с тремя отдельными ассетами и visibility. Файлы:

- `usd/LAB-001_variants.usdnc` — 6,300 B, 1 Sphere.
- `usd/LAB-001_separate_assets.usdnc` — 6,266 B, 3 Sphere.
- Разница: вариантный файл больше на 34 B (0.54%).

В Houdini 21.0.729 измерено по 600 переключений после 60 прогревочных операций; последовательность циклически выбирала ceramic/metal/emissive. Измерение in-memory USD Python API включает вызовы Python/USD, но не загрузку файла и не рендер:

- Variant: `SetVariantSelection` + разрешение binding — median 14.625 µs, mean 16.903 µs, p95 26.500 µs.
- Отдельные ассеты: запись visibility для трёх корней — median 8.333 µs, mean 8.369 µs, p95 8.667 µs.

В этом измерении переключение visibility оказалось быстрее; размер файлов практически одинаков. Геометрия здесь — аналитический `UsdGeomSphere` без массива вершин/индексов, поэтому результат не предсказывает размер или скорость для тяжёлых polygon meshes. Это замер конкретной сцены, не общий вывод о производительности.

## Файлы проекта

- `LAB-001.hip` — 740,182 B.
- `usd/LAB-001_common_scene.usdnc` — 5,643 B.
- `usd/LAB-001_variants.usdnc` — 6,300 B.
- `usd/LAB-001_separate_assets.usdnc` — 6,266 B.
- `previews/{ceramic,metal,emissive}.exr` и `previews/LAB001_{ceramic,metal,emissive}.png`.
- JSON-отчёты: `lab001_export_metrics.json`, `lab001_render_metrics.json`, `lab001_switch_benchmark.json`, `lab001_final_verification.json`.

USD экспортирован в `.usdnc` из-за Houdini Non-Commercial. Все ожидаемые файлы повторно проверены на наличие и ненулевой размер; текущий HIP повторно открыт в Hython для проверки камеры и совпадения Karma settings.

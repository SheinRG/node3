# Limitations

Facade gives an advisory estimate from a single photo. These are the known limits, how much they matter, and what the app does about them.

| Limitation | Impact | Mitigation |
|---|---|---|
| **Single viewpoint**: side and rear walls are not visible | Only the photographed facade is measured | "Similar sides" multiplier, clearly shown in the report; multi-photo stitching is future work |
| **Planar facade assumption**: the homography treats the facade as one flat plane | Balconies, pillars and projections that stick out are slightly mis-measured | Pillars use a faces multiplier; balconies count the front face only; the accuracy band reflects this |
| **Reference scale error**: a wrong reference length or a sloppy line scales every area | A 5% error in the reference becomes ~10% in area | Presets for standard sizes, draggable endpoints, optional facade-width cross-check with a warning over 15% |
| **Perspective skipped** | Areas far from the camera are under-counted | Badge drops to ±20% and explains why |
| **Occlusion** by trees, cars, wires, gates | Hidden wall is not measured or is mislabelled | Brush/eraser to fix masks; users can extend masks behind obstacles |
| **Lighting** affects preview realism | Strong shadows or glare make materials look off | Luminance-preserving blend with a strength slider; "hold for original" |
| **AI render may hallucinate** details | The render can change windows, add elements or alter geometry | Always optional, clearly labelled "AI render: details may differ"; estimates never use it |
| **Sample rates** vary by city and supplier | Totals can be off by a lot in a different market | Every rate is editable per project and marked "Sample rates" |
| **Labour rates** vary by contractor, height and access | Scaffolding and difficult access are not priced | Contingency line; editable labour rates |
| **No structural assessment** | Cladding weight, wall condition, waterproofing are not checked | Disclaimer on every page; suitability notes per material |
| **Segmentation errors** on low-contrast surfaces | Smart select may leak into similar-coloured areas | Exclude points, brush/eraser, polygon fallback |
| **Quantities exclude extras** such as adhesive, grout, trims, sealants, scaffolding | Real material lists are longer | Wastage %, contingency, and the report lists assumptions |

Estimates are advisory and not legally binding. Verify measurements on site.

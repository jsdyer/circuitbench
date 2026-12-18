# Circuit Bench

[Open Circuit Bench](https://coolcode.ca/circuitbench/) to try three low-voltage electronics experiments in the browser. You can change the component values, follow a labelled schematic, see the calculation and print a build sheet with space to record a measurement.

<!-- coolcode:guide -->
Try two 10 kΩ resistors on 5 V in Voltage divider. Add a 10 kΩ load and watch the midpoint fall from 2.50 V to 1.67 V. Print the circuit and compare your reading with the prediction.
<!-- /coolcode:guide -->

## Before building

The examples assume a current-limited DC bench supply that holds its set voltage. This tool covers 0.5–5 V DC only. Set a current limit no higher than 20 mA, respecting any lower limits for the parts. These bounds define the exercises. They do not establish ratings for your parts. Turn the output off before wiring. Check the actual data sheets, including polarity and power ratings. Keep these examples separate from batteries, mains and board pins. If the supply enters current limiting, the assumed voltage may no longer hold.

The numbers are illustrative predictions. There is no hardware connection. A browser visit may load the standard CoolCode navigation and visit counter. Circuit values stay in memory in the tab. The calculator makes no requests with them and uses no local storage, URL parameters, API keys or scheduled data collection. Switching experiments preserves your inputs until you reset that experiment or reload. External reference links open only when followed. Printing opens your browser's print dialog.

## Experiments

- **LED resistor** uses one LED, its typical and minimum forward drops in volts, a current ceiling in mA and the maximum supply voltage. Set the ceiling below the LED's continuous rating. For a ±5% resistor, the minimum nominal resistance in ohms is 1000 × (supply − minimum drop) ÷ (0.95 × current ceiling). The first E24 value at or above that resistance is selected. You can try larger parts through 910 kΩ. Editing an LED input returns to the smallest fit. The band drawing represents a four-band resistor. At 5 V with a 1.9 V minimum, 2 V typical and 10 mA ceiling, 330 Ω gives about 9.09 mA at the typical drop. The upper estimate is 9.89 mA with 30.65 mW dissipated in the resistor at 95% of nominal resistance. This fixed-drop approximation depends on the supplied limits holding across current and temperature. Check actual dissipation and allow margin.
- **Voltage divider** treats an optional load as a resistance from OUT to 0 V. It places RL in parallel with R2 before applying the ordinary divider formula. Output loss is the percentage decrease from the unloaded voltage. Supply current is in mA when resistance is in kΩ. Parts are nominal. A resistive load models neither a regulated supply nor an arbitrary device.
- **RC charging** starts at 0 V and applies a step through R. The time constant τ in ms is resistance in kΩ times capacitance in µF. Time to a fraction f of the supply is −τ × ln(1 − f). With 10 kΩ and 100 µF, τ is 1 second and 90% takes about 2.30 seconds. The graph shows 0–5τ. The model ignores leakage, tolerances and measurement loading. Choose a capacitor rated above the supply and observe polarity. Check for zero voltage before changing the circuit.

The numeric controls accept up to three decimal places. Invalid values hide the result and disable the print button. Each experiment starts with a working example. The **Reset** button restores its first example.

## Sources

The schematics and chart are drawn locally from the calculations. The references below explain the models and component conventions.

- [DigiKey LED series resistor calculator](https://www.digikey.ca/en/resources/conversion-calculators/conversion-calculator-led-series-resistor) and [SparkFun polarity guide (PDF)](https://learn.sparkfun.com/tutorials/polarity/all.pdf#page=2)
- Vishay [preferred resistor values](https://www.vishay.com/docs/31001/dectable.pdf) and [colour coding](https://www.vishay.com/docs/20143/colorcod.pdf) (PDFs)
- [Analog Devices divider equation](https://www.analog.com/en/resources/glossary/voltage-divider.html) and [Texas Instruments on output loading (PDF)](https://www.ti.com/lit/an/slaa067/slaa067.pdf#page=7)
- [Analog Devices RC charging](https://wiki.analog.com/university/courses/engineering_discovery/lab_2) and [Nippon Chemi-Con capacitor precautions (PDF)](https://www.chemi-con.co.jp/en/catalog/pdf/al-e/al-sepa-e/001-guide/al-precaution-e-2020.pdf#page=1)
- [Keysight on DC power supply current limits (PDF)](https://www.keysight.com/us/en/assets/7018-03105/application-notes/5990-8888.pdf#page=14)

Further activities include a [circuits word search](https://coolcode.ca/puzzlepress/#theme=circuits&seed=1997), [weather display](https://coolcode.ca/stationkit/) and [tide clock](https://coolcode.ca/tidedial/).

## Expand or customize

1. Edit `web/config.mjs`. Each project has labelled field ranges, notes and an `examples` array. For instance append `['4.5 V test', {supply:4.5, top:2.2, bottom:4.4, load:''}]` to `projects.divider.examples`. The selector picks it up automatically. Expect a 3.00 V open output. Keep the units and safety bounds above. If you change component conventions, review the referenced manufacturer tables and update `web/model.mjs`, explanatory copy and tests together.
2. Refresh the static site locally. No network refresh is needed. Run these checks from the repository root.

   ```sh
   node --test tests/*.test.mjs
   python3 -m unittest discover -s tests -v
   python3 scripts/build.py
   python3 -m http.server 8000 --directory dist
   ```

   Visit [the local preview](http://localhost:8000/) and try the new example. The parent site's metrics asset is absent locally. Stop the preview server after inspection. For the browser checks install the test-only dependencies once and run the smoke test.

   ```sh
   python3 -m pip install -r tests/browser-requirements.txt
   python3 -m playwright install chromium
   python3 tests/browser_smoke.py
   ```

   With an existing Chromium executable, set `CHROMIUM_PATH` instead of downloading a browser. Inspect the desktop and phone captures under `browser-checks/` and use print preview.
3. Publish reviewed source changes to `main` with GitHub Pages set to GitHub Actions. The workflow checks the code, builds offline and deploys the generated site. Keep `dist/` out of Git. Verify the public URL and the three example results above. Keep the relative app imports, build-time navigation pass, commitments, source and issue links intact.
4. Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for affected registrations. Copy the reviewed `tool.json` metadata to the hub catalogue, sync the guide with `python3 scripts/sync_guides.py --tool circuitbench`, regenerate the hub README, check the inventory, handoffs, Worker and sitemap, and verify the live links. The calculator has no refresh schedule or external dataset.

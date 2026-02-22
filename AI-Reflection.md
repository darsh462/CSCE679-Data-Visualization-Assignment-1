# AI Reflection (Assignment 1)

-   When I first started this assignment, I understood the visualization requirements conceptually, but I wasn’t completely confident about structuring the data and organizing the D3 workflow efficiently. I used ChatGPT primarily as a technical assistant to clarify implementation details and to think through design decisions.

-   The most helpful part of using AI was in planning the data transformation pipeline. Since the dataset was daily temperature records, I needed to group data by year and month and compute monthly aggregates. ChatGPT helped me reason through how to structure the nested data properly so that each matrix cell could access both the aggregated values and the daily records for the mini line chart.

-   Another area where AI was useful was in organizing the visualization code into modular components. Instead of writing everything inside a single block, I structured the code into functions such as data loading, matrix rendering, legend creation, and interaction handling. This made the code cleaner and easier to debug. AI also reminded me to avoid hard-coded constants and centralize configuration values, which improved maintainability.

-   The tooltip and toggle interaction were parts where I needed clarification on event handling in D3. AI helped me understand how to update visual encodings dynamically without redrawing the entire visualization. However, I still had to adjust positioning, scaling, and styling manually to ensure the visualization matched the assignment requirements.

-   I did not copy large blocks of code blindly. Instead, I used AI to understand concepts, debug smaller sections, and verify that my approach aligned with the grading rubric. I tested and modified the code independently to ensure correctness and alignment with the provided example.

-   Overall, AI acted as a supportive development partner rather than a replacement for my own reasoning. It accelerated debugging and architectural decisions, but the final integration, styling adjustments, and verification were done through my own testing and refinement process.

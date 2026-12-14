"""
Phase 4: AI-Powered UI Planner

Receives query metadata (question, SQL, columns, sample results) and uses Groq
to intelligently determine optimal visualization components and dashboard layout.

Supported Components:
- KPI: Key Performance Indicators
- Table: Tabular data display
- BarChart: Vertical bar charts
- PieChart: Pie/donut charts
- LineChart: Time series and trends
- HorizontalBarChart: Horizontal bar charts
- Tabs: Tabbed interfaces

Architecture:
1. Build Groq prompt with schema and data context
2. Call Groq API (zero-shot UI planning)
3. Parse JSON response with strict validation
4. Return structured UI plan with component definitions
"""

import os
import json
from typing import List, Dict, Any, Optional, Literal, Union
from pydantic import BaseModel, Field, ConfigDict
from groq import Groq
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize Groq client
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))


# ============================================================================
# Pydantic Models for UI Components
# ============================================================================


class KPIComponent(BaseModel):
    """KPI card for displaying key metrics."""
    type: Literal["KPI"] = "KPI"
    title: str = Field(..., description="KPI title/label")
    field: str = Field(..., description="Field name from result set")
    metric: Optional[str] = Field(
        None, 
        description="Metric type: count, sum, avg, max, min"
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "KPI",
                "title": "Average Mathematics Score",
                "field": "marks",
                "metric": "avg"
            }
        }
    )


class TableComponent(BaseModel):
    """Table component for displaying detailed data."""
    type: Literal["Table"] = "Table"
    title: str = Field(..., description="Table title")
    columns: Optional[List[str]] = Field(
        None,
        description="Specific columns to display. None = all columns"
    )
    sortBy: Optional[str] = Field(None, description="Default sort column")
    sortOrder: Optional[Literal["asc", "desc"]] = Field(
        "asc",
        description="Sort order"
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "Table",
                "title": "Detailed Results",
                "columns": ["student_name", "marks"],
                "sortBy": "marks",
                "sortOrder": "desc"
            }
        }
    )


class BarChartComponent(BaseModel):
    """Vertical bar chart component."""
    type: Literal["BarChart"] = "BarChart"
    title: str = Field(..., description="Chart title")
    x_axis: str = Field(..., description="X-axis field")
    y_axis: str = Field(..., description="Y-axis field")
    color: Optional[str] = Field("blue", description="Chart color")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "BarChart",
                "title": "Top Students",
                "x_axis": "student_name",
                "y_axis": "marks",
                "color": "blue"
            }
        }
    )


class PieChartComponent(BaseModel):
    """Pie/donut chart component."""
    type: Literal["PieChart"] = "PieChart"
    title: str = Field(..., description="Chart title")
    nameField: str = Field(..., description="Field for pie slice labels")
    valueField: str = Field(..., description="Field for pie slice values")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "PieChart",
                "title": "Distribution by Subject",
                "nameField": "subject",
                "valueField": "marks"
            }
        }
    )


class LineChartComponent(BaseModel):
    """Line chart for trends and time series."""
    type: Literal["LineChart"] = "LineChart"
    title: str = Field(..., description="Chart title")
    x_axis: str = Field(..., description="X-axis field (typically time)")
    y_axis: str = Field(..., description="Y-axis field (typically value)")
    strokeColor: Optional[str] = Field("green", description="Line color")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "LineChart",
                "title": "Marks Trend Over Time",
                "x_axis": "exam_date",
                "y_axis": "marks",
                "strokeColor": "green"
            }
        }
    )


class HorizontalBarChartComponent(BaseModel):
    """Horizontal bar chart component."""
    type: Literal["HorizontalBarChart"] = "HorizontalBarChart"
    title: str = Field(..., description="Chart title")
    x_axis: str = Field(..., description="X-axis field (values)")
    y_axis: str = Field(..., description="Y-axis field (categories)")
    color: Optional[str] = Field("purple", description="Chart color")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "HorizontalBarChart",
                "title": "Student Performance",
                "x_axis": "marks",
                "y_axis": "student_name",
                "color": "purple"
            }
        }
    )


class TabsComponent(BaseModel):
    """Tabs component for organizing multiple visualizations."""
    type: Literal["Tabs"] = "Tabs"
    title: str = Field(..., description="Tabs container title")
    tabs: List[Dict[str, Any]] = Field(
        ...,
        description="List of tab definitions with component specs"
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "type": "Tabs",
                "title": "Analysis Views",
                "tabs": [
                    {
                        "name": "Summary",
                        "component": {
                            "type": "KPI",
                            "title": "Total",
                            "field": "marks"
                        }
                    }
                ]
            }
        }
    )


# Union type for all components (for type hinting)
ComponentType = Union[
    KPIComponent,
    TableComponent,
    BarChartComponent,
    PieChartComponent,
    LineChartComponent,
    HorizontalBarChartComponent,
    TabsComponent
]


class UIPlan(BaseModel):
    """
    AI-generated UI plan for rendering query results.

    Defines dashboard structure, components, and their configurations
    based on query context and result metadata.
    """

    layout: Literal["dashboard", "card-grid", "tabs"] = Field(
        "dashboard",
        description="Overall layout type"
    )

    title: Optional[str] = Field(
        None,
        description="Dashboard title"
    )

    description: Optional[str] = Field(
        None,
        description="Dashboard description"
    )

    components: List[Dict[str, Any]] = Field(
        ...,
        description="List of UI components to render"
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "layout": "dashboard",
                "title": "Student Performance",
                "components": [
                    {
                        "type": "KPI",
                        "title": "Average Marks",
                        "field": "marks",
                        "metric": "avg"
                    },
                    {
                        "type": "BarChart",
                        "title": "Top Students",
                        "x_axis": "student_name",
                        "y_axis": "marks"
                    },
                    {
                        "type": "Table",
                        "title": "Detailed Results",
                        "columns": ["student_name", "marks"]
                    }
                ]
            }
        }
    )


# ============================================================================
# Groq Prompt Building
# ============================================================================

def build_ui_planner_prompt(
    question: str,
    sql: str,
    columns: List[str],
    sample_results: List[Dict[str, Any]]
) -> str:

    sample_json = json.dumps(sample_results, indent=2, default=str)

    prompt = f"""
You are an expert UI/UX architect specializing in analytics dashboards and data visualization.

Your job is to analyze query results and create the BEST dashboard layout for end users.

USER QUESTION:
{question}

SQL QUERY:
{sql}

RESULT COLUMNS:
{', '.join(columns)}

SAMPLE DATA (FIRST 5 ROWS):
{sample_json}

SUPPORTED COMPONENTS:
1. KPI
2. Table
3. BarChart
4. HorizontalBarChart
5. PieChart
6. LineChart
7. Tabs

REQUIRED RESPONSE FORMAT (JSON ONLY):

{{
    "layout": "dashboard",
    "title": "Dashboard Title",
    "description": "Dashboard Description",
    "components": [
        {{
            "type": "ComponentType",
            "title": "Component Title"
        }}
    ]
}}

RULES:

1. Return ONLY valid JSON.
2. Do NOT return markdown.
3. Do NOT return explanations.
4. Do NOT wrap JSON inside code blocks.
5. Include 2-4 components whenever possible.
6. Always include at least one Table component.
7. Use ONLY column names that exist in RESULT COLUMNS.
8. Field names must match EXACTLY.
9. Response must be valid JSON parsable by json.loads().
10. Prefer visualizations over tables when appropriate.

KPI RULES:

- Use KPI for count, sum, avg, min, max metrics.

Example:

{{
    "type": "KPI",
    "title": "Average Marks",
    "field": "marks",
    "metric": "avg"
}}

BAR CHART RULES:

- Use for categorical comparisons.
- x_axis MUST be categorical/text.
- y_axis MUST be numeric.

Example:

{{
    "type": "BarChart",
    "title": "Marks by Subject",
    "x_axis": "subject",
    "y_axis": "marks"
}}

HORIZONTAL BAR CHART RULES:

- Use for rankings, Top N, Bottom N, percentage rankings.
- x_axis MUST be numeric.
- y_axis MUST be categorical/text.
- NEVER place text fields on x_axis.
- NEVER place numeric fields on y_axis.

CORRECT:

{{
    "type": "HorizontalBarChart",
    "title": "Subject Contribution Ranking",
    "x_axis": "percentage",
    "y_axis": "subject"
}}

INCORRECT:

{{
    "type": "HorizontalBarChart",
    "title": "Subject Contribution Ranking",
    "x_axis": "subject",
    "y_axis": "percentage"
}}

PIE CHART RULES:

- Use for percentage distributions.
- Use for contribution analysis.
- Use for part-to-whole relationships.
- x_axis MUST be categorical/text.
- y_axis MUST be numeric.

Example:

{{
    "type": "PieChart",
    "title": "Percentage Contribution by Subject",
    "x_axis": "subject",
    "y_axis": "percentage"
}}

LINE CHART RULES:

- Use only for time-series or trend analysis.
- x_axis MUST be date/time.
- y_axis MUST be numeric.

Example:

{{
    "type": "LineChart",
    "title": "Marks Trend",
    "x_axis": "exam_date",
    "y_axis": "marks"
}}

TABLE RULES:

Always include one table.

Example:

{{
    "type": "Table",
    "title": "Detailed Results",
    "columns": {columns}
}}

DASHBOARD DESIGN GUIDELINES:

- Rankings → HorizontalBarChart + Table
- Percentages → PieChart + HorizontalBarChart + Table
- Trends → LineChart + Table
- Aggregates → KPI + Chart + Table
- Category Comparisons → BarChart + Table

Generate the optimal dashboard plan now.
"""

    return prompt.strip()

# ============================================================================
# Groq Integration
# ============================================================================


def generate_ui_plan_from_groq(
    question: str,
    sql: str,
    columns: List[str],
    sample_results: List[Dict[str, Any]]
) -> UIPlan:
    """
    Call Groq API to generate UI plan based on query context.

    Args:
        question: Original user question
        sql: Generated SQL query
        columns: Result column names
        sample_results: First 5 rows of results

    Returns:
        Validated UIPlan object

    Raises:
        ValueError: If JSON parsing or validation fails
        Exception: If Groq API call fails
    """

    # Build prompt for Groq
    prompt = build_ui_planner_prompt(question, sql, columns, sample_results)

    try:
        # Call Groq API
        response = groq_client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.3,  # Low temperature for consistency
            max_tokens=2048
        )

        # Extract response content
        response_text = response.choices[0].message.content.strip()

        # Remove markdown code blocks if present
        response_text = response_text.replace("```json", "").replace("```", "").strip()

        # Parse JSON
        try:
            plan_dict = json.loads(response_text)
        except json.JSONDecodeError as e:
            raise ValueError(
                f"Failed to parse Groq response as JSON: {str(e)}\n"
                f"Response: {response_text}"
            )

        # Validate against UIPlan schema
        try:
            ui_plan = UIPlan(**plan_dict)
        except Exception as e:
            raise ValueError(
                f"UI Plan validation failed: {str(e)}\n"
                f"Parsed data: {json.dumps(plan_dict, indent=2)}"
            )

        return ui_plan

    except json.JSONDecodeError as e:
        raise ValueError(f"JSON parsing error in UI planner: {str(e)}")
    except Exception as e:
        raise Exception(f"Groq API error in UI planner: {str(e)}")


# ============================================================================
# Public API
# ============================================================================


def generate_ui_plan(
    question: str,
    sql: str,
    columns: List[str],
    result: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Main entry point for Phase 4: UI Planning.

    Takes query metadata and generates an AI-powered UI plan.

    Args:
        question: Original user question
        sql: Generated SQL query
        columns: Result column names
        result: Complete query results (will use first 5 rows)

    Returns:
        Dictionary representation of UIPlan with keys:
        - layout: "dashboard", "card-grid", or "tabs"
        - title: Dashboard title
        - description: Dashboard description
        - components: List of component definitions

    Example:
        >>> question = "Show top 10 students by marks"
        >>> sql = "SELECT student_name, marks FROM student_marks ORDER BY marks DESC LIMIT 10;"
        >>> columns = ["student_name", "marks"]
        >>> result = [{"student_name": "Alice", "marks": 99}, ...]
        >>> plan = generate_ui_plan(question, sql, columns, result)
        >>> print(plan["components"])
        [{"type": "BarChart", "title": "Top Students", ...}]
    """

    # Get first 5 rows for context
    sample_results = result[:5] if result else []

    # Generate UI plan using Groq
    ui_plan = generate_ui_plan_from_groq(
        question=question,
        sql=sql,
        columns=list(columns),
        sample_results=sample_results
    )

    # Return as dictionary for JSON serialization
    return ui_plan.dict()

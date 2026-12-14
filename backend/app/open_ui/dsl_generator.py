"""
Phase 5: Open UI DSL Generator

Convert the AI-generated UI plan JSON into an Open UI DSL string.
The generator supports Stack, Card, CardHeader, TextContent, Tag, Table,
Tabs, KPI, BarChart, PieChart, LineChart, and HorizontalBarChart.
"""

import json
from typing import Any, Dict, List, Optional


class OpenUIDSLGenerator:
    """Generates Open UI DSL text from a UI plan and query results."""

    def __init__(self):
        self._definitions: List[str] = []
        self._counters: Dict[str, int] = {}

    def generate(self, ui_plan: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        """
        Generate a DSL string from a UI plan and query result rows.

        Args:
            ui_plan: AI-generated UI plan dictionary.
            result: Query result rows.

        Returns:
            A string containing Open UI DSL.
        """
        if not isinstance(ui_plan, dict):
            raise ValueError("ui_plan must be a dictionary")

        if not isinstance(result, list):
            raise ValueError("result must be a list of rows")

        self._reset()

        components = ui_plan.get("components", [])
        if not components:
            raise ValueError("UI plan must include at least one component")

        root_children: List[str] = []
        for component in components:
            component_name = self._render_component(component, result)
            root_children.append(component_name)

        layout = ui_plan.get("layout", "dashboard")
        root_name = "root"

        if layout == "tabs":
            tabs_entries = []
            for index, component in enumerate(components, start=1):
                title = component.get("title") or f"Tab {index}"
                child_name = root_children[index - 1]
                tabs_entries.append(
                    f"{{\"name\": {self._format_literal(title)}, \"content\": {child_name}}}"
                )

            separator = ",\n    "
            joined_tabs = separator.join(tabs_entries)
            root_definition = (
                f"{root_name} = Tabs([\n"
                f"    {joined_tabs}\n"
                f"])"
            )
        else:
            root_definition = f"{root_name} = Stack([{', '.join(root_children)}])"

        self._definitions.append(root_definition)
        return "\n\n".join(self._definitions)

    def _reset(self) -> None:
        self._definitions = []
        self._counters = {}

    def _new_name(self, base: str) -> str:
        count = self._counters.get(base, 0) + 1
        self._counters[base] = count
        return f"{base}{count}" if count > 1 else base

    def _render_component(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        component_type = component.get("type")
        if component_type == "KPI":
            return self._render_kpi(component, result)
        if component_type == "Table":
            return self._render_table(component, result)
        if component_type == "BarChart":
            return self._render_bar_chart(component, result)
        if component_type == "PieChart":
            return self._render_pie_chart(component, result)
        if component_type == "LineChart":
            return self._render_line_chart(component, result)
        if component_type == "HorizontalBarChart":
            return self._render_horizontal_bar_chart(component, result)
        if component_type == "Tabs":
            return self._render_tabs(component, result)

        raise ValueError(f"Unsupported component type: {component_type}")

    def _render_kpi(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "KPI")
        field = component.get("field")
        metric = component.get("metric", "count")
        value = self._compute_kpi_value(field, metric, result)

        card_name = self._new_name("kpiCard")

        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    TextContent({self._format_literal(title)}),\n"
            f"    TextContent({self._format_literal(value)}),\n"
            f"    Tag({self._format_literal(metric)})\n"
            f"])"
             )

        return card_name

    def _render_table(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "Table")
        columns = component.get("columns")
        if not columns:
            columns = list(result[0].keys()) if result else []

        table_name = self._new_name("table")
        col_lines = [
            f"    Col({self._format_literal(column)}, {self._format_literal(column)})"
            for column in columns
        ]

        separator = ",\n"
        joined_cols = separator.join(col_lines)
        self._definitions.append(
            f"{table_name} = Table([\n"
            f"{joined_cols}\n"
            f"])"
        )

        card_name = self._new_name("tableCard")
        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    CardHeader({self._format_literal(title)}, \"\"),\n"
            f"    {table_name}\n"
            f"])"
        )

        return card_name

    def _render_bar_chart(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "Bar Chart")
        x_axis = component["x_axis"]
        y_axis = component["y_axis"]
        labels = self._extract_labels(result, x_axis)
        values = self._extract_values(result, y_axis)

        chart_name = self._new_name("chart")
        dataset = {
            "name": y_axis,
            "data": values
        }
        self._definitions.append(
            f"{chart_name} = BarChart({self._format_literal(labels)}, {self._format_literal([dataset])})"
        )

        card_name = self._new_name("chartCard")
        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    CardHeader({self._format_literal(title)}, \"\"),\n"
            f"    {chart_name}\n"
            f"])"
        )

        return card_name

    def _render_pie_chart(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "Pie Chart")

        # Support both planner formats
        name_field = component.get("nameField") or component.get("x_axis")
        value_field = component.get("valueField") or component.get("y_axis")

        if not name_field or not value_field:
            raise ValueError(
                "PieChart requires nameField/valueField or x_axis/y_axis"
            )

        labels, values = self._grouped_pie_data(
            result,
            name_field,
            value_field
        )

        chart_name = self._new_name("chart")
        self._definitions.append(
            f"{chart_name} = PieChart({self._format_literal(labels)}, {self._format_literal(values)}, \"donut\")"
        )

        card_name = self._new_name("chartCard")
        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    CardHeader({self._format_literal(title)}, \"\"),\n"
            f"    {chart_name}\n"
            f"])"
        )

        return card_name

    def _render_line_chart(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "Line Chart")
        x_axis = component["x_axis"]
        y_axis = component["y_axis"]
        labels = self._extract_labels(result, x_axis)
        values = self._extract_values(result, y_axis)

        chart_name = self._new_name("chart")
        dataset = {
            "name": y_axis,
            "data": values
        }
        self._definitions.append(
            f"{chart_name} = LineChart({self._format_literal(labels)}, {self._format_literal([dataset])})"
        )

        card_name = self._new_name("chartCard")
        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    CardHeader({self._format_literal(title)}, \"\"),\n"
            f"    {chart_name}\n"
            f"])"
        )

        return card_name

    def _render_horizontal_bar_chart(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "Horizontal Bar Chart")
        x_axis = component["x_axis"]
        y_axis = component["y_axis"]
        labels = self._extract_labels(result, y_axis)
        values = self._extract_values(result, x_axis)

        chart_name = self._new_name("chart")
        dataset = {
            "name": x_axis,
            "data": values
        }
        self._definitions.append(
            f"{chart_name} = HorizontalBarChart({self._format_literal(labels)}, {self._format_literal([dataset])})"
        )

        card_name = self._new_name("chartCard")
        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    CardHeader({self._format_literal(title)}, \"\"),\n"
            f"    {chart_name}\n"
            f"])"
        )

        return card_name

    def _render_tabs(self, component: Dict[str, Any], result: List[Dict[str, Any]]) -> str:
        title = component.get("title", "Tabs")
        tabs_list = component.get("tabs")
        if not isinstance(tabs_list, list) or not tabs_list:
            raise ValueError("Tabs component must contain a non-empty tabs list")

        tab_entries = []
        for index, tab in enumerate(tabs_list, start=1):
            tab_title = tab.get("name") or f"Tab {index}"
            tab_component = tab.get("component") or tab.get("content")
            if not isinstance(tab_component, dict):
                raise ValueError("Each tab must define a component dictionary")
            child_name = self._render_component(tab_component, result)
            tab_entries.append(
                f"{{\"name\": {self._format_literal(tab_title)}, \"content\": {child_name}}}"
            )

        tabs_name = self._new_name("tabs")
        separator = ",\n    "
        joined_tabs = separator.join(tab_entries)
        self._definitions.append(
            f"{tabs_name} = Tabs([\n"
            f"    {joined_tabs}\n"
            f"])"
        )

        card_name = self._new_name("card")
        self._definitions.append(
            f"{card_name} = Card([\n"
            f"    CardHeader({self._format_literal(title)}, \"\"),\n"
            f"    {tabs_name}\n"
            f"])"
        )

        return card_name

    def _extract_labels(self, result: List[Dict[str, Any]], x_axis: str) -> List[Any]:
        labels = [row.get(x_axis) for row in result if x_axis in row]
        return [self._normalize_value(value) for value in labels]

    def _extract_values(self, result: List[Dict[str, Any]], y_axis: str) -> List[Any]:
        values = [row.get(y_axis) for row in result if y_axis in row]
        return [self._normalize_value(value) for value in values]

    def _grouped_pie_data(self, result: List[Dict[str, Any]], name_field: str, value_field: str):
        grouped: Dict[str, float] = {}
        for row in result:
            if name_field not in row or value_field not in row:
                continue
            key = str(row[name_field])
            value = self._normalize_value(row[value_field])
            grouped[key] = grouped.get(key, 0) + (float(value) if isinstance(value, (int, float, str)) and str(value).replace('.', '', 1).isdigit() else 0)

        labels = list(grouped.keys())
        values = [grouped[label] for label in labels]
        return labels, values

    def _compute_kpi_value(self, field: Optional[str], metric: str, result: List[Dict[str, Any]]) -> str:
        metric = (metric or "count").lower()
        if metric == "count":
            return str(len(result))

        if not field:
            return "0"

        numeric_values = [self._as_number(row[field]) for row in result if field in row and self._is_number(row[field])]
        if not numeric_values:
            return "0"

        if metric == "sum":
            return str(sum(numeric_values))
        if metric == "avg":
            return str(sum(numeric_values) / len(numeric_values))
        if metric == "max":
            return str(max(numeric_values))
        if metric == "min":
            return str(min(numeric_values))

        return str(numeric_values[-1])

    def _normalize_value(self, value: Any) -> Any:
        if isinstance(value, bool):
            return value
        if value is None:
            return ""
        if isinstance(value, (int, float)):
            return value
        return str(value)

    def _as_number(self, value: Any) -> float:
        if isinstance(value, (int, float)):
            return float(value)
        try:
            return float(str(value))
        except (ValueError, TypeError):
            return 0.0

    def _is_number(self, value: Any) -> bool:
        if isinstance(value, (int, float)):
            return True
        try:
            float(str(value))
            return True
        except (ValueError, TypeError):
            return False

    def _format_literal(self, value: Any) -> str:
        if isinstance(value, str):
            return json.dumps(value)
        if isinstance(value, bool):
            return "true" if value else "false"
        if value is None:
            return "null"
        if isinstance(value, (int, float)):
            return str(value)
        if isinstance(value, list):
            return "[" + ", ".join(self._format_literal(item) for item in value) + "]"
        if isinstance(value, dict):
            items = [f"{self._format_literal(key)}: {self._format_literal(val)}" for key, val in value.items()]
            return "{" + ", ".join(items) + "}"
        return json.dumps(str(value))

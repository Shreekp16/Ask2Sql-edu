export type PrimitiveValue = string | number | boolean | null;

export interface DSLValueArray extends Array<DSLValue> {}

export interface DSLValueObject {
  [key: string]: DSLValue;
}

export type DSLValue = PrimitiveValue | DSLNode | DSLValueArray | DSLValueObject;

export type ColumnDefinition = {
  type: 'Column';
  props: {
    field: string;
    header: string;
  };
};

export type TabEntry = {
  name?: string;
  content: DSLNode;
};

export type StackNode = {
  type: 'Stack';
  children: DSLNode[];
};

export type CardNode = {
  type: 'Card';
  children: DSLNode[];
};

export type TabsNode = {
  type: 'Tabs';
  children: TabEntry[];
};

export type CardHeaderNode = {
  type: 'CardHeader';
  props: {
    title: string;
    subtitle: string;
  };
};

export type TextContentNode = {
  type: 'TextContent';
  props: {
    text: string;
  };
};

export type TagNode = {
  type: 'Tag';
  props: {
    text: string;
  };
};

export type TableNode = {
  type: 'Table';
  children: ColumnDefinition[];
};

export type ChartSeries = {
  name: string;
  data: Array<number | string>;
};

export type BarChartNode = {
  type: 'BarChart';
  props: {
    labels: Array<string | number>;
    series: ChartSeries[];
  };
};

export type LineChartNode = {
  type: 'LineChart';
  props: {
    labels: Array<string | number>;
    series: ChartSeries[];
  };
};

export type HorizontalBarChartNode = {
  type: 'HorizontalBarChart';
  props: {
    labels: Array<string | number>;
    series: ChartSeries[];
  };
};

export type KPINode = {
  type: 'KPI';
  props: {
    title: string;
    value: string | number;
    subtitle?: string;
  };
};

export type PieChartNode = {
  type: 'PieChart';
  props: {
    labels: Array<string | number>;
    values: number[];
    variant?: string;
  };
};

export type ReferenceNode = {
  type: 'Reference';
  props: {
    name: string;
  };
};

export type DSLNode =
  | StackNode
  | CardNode
  | TabsNode
  | CardHeaderNode
  | TextContentNode
  | TagNode
  | TableNode
  | ColumnDefinition
  | KPINode
  | BarChartNode
  | LineChartNode
  | HorizontalBarChartNode
  | PieChartNode
  | ReferenceNode;

export type DSLNodeChildren = Array<DSLNode | ColumnDefinition | TabEntry>;

const TOKEN_REGEX =/([A-Za-z_][A-Za-z0-9_]*)|("[^"]*")|(\[|\]|\(|\)|\{|\}|,|=)|(:)|([0-9]+(?:\.[0-9]+)?)|(\s+)/g;
type Token = {
  type: 'identifier' | 'string' | 'number' | 'punctuation' | 'whitespace';
  value: string;
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let match: RegExpExecArray | null;

  while ((match = TOKEN_REGEX.exec(input))) {
    const [, identifier, stringValue, punctuation, colon, number, whitespace] = match;
    if (identifier) {
      tokens.push({ type: 'identifier', value: identifier });
    } else if (stringValue) {
      tokens.push({ type: 'string', value: JSON.parse(stringValue) });
    } else if (number) {
      tokens.push({ type: 'number', value: number });
    } else if (punctuation || colon) {
      tokens.push({ type: 'punctuation', value: punctuation ?? colon });
    } else if (whitespace) {
      // ignore whitespace
    }
  }

  return tokens;
}

export class DSLParser {
  private tokens: Token[] = [];
  private index = 0;
  private definitions: Record<string, DSLNode> = {};

  parse(input: string): DSLNode {
    this.tokens = tokenize(input);
    this.index = 0;
    this.definitions = {};

    while (!this.eof()) {
      this.parseDefinition();
    }

    this.resolveReferences();

    if (!this.definitions.root) {
      throw new Error('DSL must define a root node');
    }

    return this.definitions.root;
  }

  private eof(): boolean {
    return this.index >= this.tokens.length;
  }

  private peek(): Token {
    return this.tokens[this.index];
  }

  private consume(): Token {
    return this.tokens[this.index++];
  }

  private expect(value: string): Token {
    const token = this.consume();
    if (!token || token.value !== value) {
      throw new Error(`Expected '${value}' but got '${token?.value ?? 'EOF'}'`);
    }
    return token;
  }

  private parseDefinition() {
    const identifier = this.consume();
    if (!identifier || identifier.type !== 'identifier') {
      throw new Error('Expected identifier at definition start');
    }

    this.expect('=');
    const node = this.parseExpression();
    this.definitions[identifier.value] = node;
  }

  private resolveReferences() {
    const resolveNode = (node: DSLValue): DSLValue => {
      if (Array.isArray(node)) {
        return node.map(resolveNode) as DSLValue[];
      }

      if (node === null || typeof node !== 'object') {
        return node;
      }

      if ('type' in node && node.type === 'Reference') {
        const referenceName = (node as any).props?.name;
        const target = this.definitions[referenceName];
        if (!target) {
          throw new Error(`Undefined reference: ${referenceName}`);
        }
        return resolveNode(target);
      }

      const resolvedNode = { ...(node as Record<string, DSLValue>) };

      if ('props' in resolvedNode && resolvedNode.props && typeof resolvedNode.props === 'object') {
        const props = resolvedNode.props as Record<string, DSLValue>;
        Object.entries(props).forEach(([key, value]) => {
          props[key] = resolveNode(value);
        });
      }

      if ('children' in resolvedNode && Array.isArray(resolvedNode.children)) {
        resolvedNode.children = (resolvedNode.children as DSLValue[]).map(resolveNode) as DSLNodeChildren;
      }

      if ('type' in resolvedNode && resolvedNode.type === 'Tabs' && Array.isArray(resolvedNode.children)) {
        resolvedNode.children = (resolvedNode.children as DSLValue[]).map((child) => {
          if (child && typeof child === 'object' && !Array.isArray(child) && 'name' in child && 'content' in child) {
            return {
              ...(child as Record<string, DSLValue>),
              content: resolveNode((child as Record<string, DSLValue>).content) as DSLNode
            } as TabEntry;
          }
          return resolveNode(child);
        }) as DSLNodeChildren;
      }

      return resolvedNode as DSLValue;
    };

    Object.keys(this.definitions).forEach((key) => {
      this.definitions[key] = resolveNode(this.definitions[key]) as DSLNode;
    });
  }

  private parseExpression(): DSLNode {
    const token = this.consume();
    if (!token) {
      throw new Error('Unexpected end of DSL');
    }

    if (token.type !== 'identifier') {
      throw new Error(`Expected expression start but got ${token.value}`);
    }

    const nodeType = token.value;
    this.expect('(');

    if (nodeType === 'Stack') {
        const children = this.parseArray(() => this.parseNodeReference());

        this.expect(')');

        return {type: 'Stack',children};
    }

    if (nodeType === 'Card') {
        const children = this.parseArray(() => this.parseValue());

        this.expect(')');

        return {type: 'Card',children};
        }

    if (nodeType === 'Tabs') {
      const children = this.parseArray(() => this.parseValue());
      this.expect(')');
      return { type: nodeType, children: children as unknown as TabEntry[] };
    }

    if (nodeType === 'TextContent') {
      const text = this.parseValue();
      this.expect(')');
      return { type: nodeType, props: { text } };
    }

    if (nodeType === 'CardHeader') {
      const title = this.parseValue();
      this.expect(',');
      const subtitle = this.parseValue();
      this.expect(')');
      return { type: nodeType, props: { title, subtitle } };
    }

    if (nodeType === 'Tag') {
      const text = this.parseValue();
      this.expect(')');
      return { type: nodeType, props: { text } };
    }

    if (nodeType === 'Table') {
      const columns = this.parseArray(() => this.parseValue());
      this.expect(')');
      return { type: nodeType, children: columns as unknown as ColumnDefinition[] };
    }

    if (nodeType === 'Col' || nodeType === 'Column') {
      const field = this.parseValue();
      this.expect(',');
      const header = this.parseValue();
      this.expect(')');
      return { type: 'Column', props: { field, header } };
    }

    if (nodeType === 'BarChart' || nodeType === 'LineChart' || nodeType === 'HorizontalBarChart') {
      const labels = this.parseValue();
      this.expect(',');
      const series = this.parseValue();
      this.expect(')');

      console.log("================================");
      console.log("PARSED CHART TYPE:", nodeType);
      console.log("PARSED LABELS:", labels);
      console.log("PARSED SERIES:", series);
      console.log("================================");

      return {
        type: nodeType,
        props: { labels, series }
      };
    }

    if (nodeType === 'PieChart') {
      const labels = this.parseValue();
      this.expect(',');
      const values = this.parseValue();
      this.expect(',');
      const variant = this.parseValue();
      this.expect(')');
      return { type: nodeType, props: { labels, values, variant } };
    }

    throw new Error(`Unsupported node type: ${nodeType}`);
  }

  private parseNodeReference(): DSLNode {
    const token = this.consume();
    if (!token || token.type !== 'identifier') {
      throw new Error('Expected node reference identifier');
    }

    return { type: 'Reference', props: { name: token.value } };
  }

  private parseArray(parseItem: () => DSLNode): DSLNode[] {
    const items: DSLNode[] = [];
    this.expect('[');

    while (this.peek().value !== ']') {
      if (this.peek().value === ',') {
        this.consume();
        continue;
      }
      items.push(parseItem());
    }

    this.expect(']');
    return items;
  }

  private parseValue(): any {
    const token = this.consume();
    if (!token) {
      throw new Error('Unexpected end of DSL value');
    }

    if (token.type === 'string') {
      return token.value;
    }

    if (token.type === 'number') {
      return Number(token.value);
    }

    if (token.type === 'identifier') {
      const next = this.peek();
      if (next && next.value === '(') {
        this.index--;
        return this.parseExpression();
      }
      return { type: 'Reference', props: { name: token.value } };
    }

    if (token.type === 'punctuation' && token.value === '[') {
      this.index--;
      return this.parseArrayValue();
    }

    if (token.type === 'punctuation' && token.value === '{') {
      this.index--;
      return this.parseObjectValue();
    }

    throw new Error(`Unsupported value token: ${token.value}`);
  }

  private parseArrayValue(): any[] {
    this.expect('[');
    const values: any[] = [];

    while (this.peek().value !== ']') {
      if (this.peek().value === ',') {
        this.consume();
        continue;
      }
      values.push(this.parseValue());
    }

    this.expect(']');
    return values;
  }

  private parseObjectValue(): Record<string, any> {
    this.expect('{');
    const object: Record<string, any> = {};

    while (this.peek().value !== '}') {
      const keyToken = this.consume();
      if (!keyToken || keyToken.type !== 'string') {
        throw new Error('Expected string key in object literal');
      }
      const key = keyToken.value;
      this.expect(':');
      const value = this.parseValue();
      object[key] = value;
      if (this.peek().value === ',') {
        this.consume();
      }
    }

    this.expect('}');
    return object;
  }
}

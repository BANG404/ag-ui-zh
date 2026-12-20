# 编写通用 Web 组件

> 使用 A2uiLitElement 编写一次自定义 A2UI Web 组件，并将其注册到 Lit、React 和 Angular 组件目录中。

规范 URL：https://a2ui.org/guides/authoring-universal-components/

通用组件让你可以使用 `A2uiLitElement` 编写一次自定义 A2UI Web 组件，并直接将其注册到 Lit、React 和 Angular 组件目录中，无需针对各框架编写包装器。你使用 Zod 模式声明组件的属性契约，`@a2ui/web_core` 会在将值传递给元素之前解析数据绑定、函数调用、子引用和操作。

将 `@a2ui/web_core`、`lit` 和 `zod` 与宿主框架的渲染器包（`@a2ui/lit`、`@a2ui/react` 或 `@a2ui/angular`）一起安装：



```bash
npm install @a2ui/web_core lit zod
```



## 第 1 步：定义组件模式

创建一个 `ComponentApi` 对象，其中包含 A2UI JSON 载荷中使用的组件 `name`，以及描述其属性的 Zod `schema`。使用 `DynamicStringSchema`，使每个字段既可以接受字面字符串，也可以接受数据模型绑定（参见[组件目录、组件和函数](/concepts/catalogs/)和[如何定义组件目录](/guides/defining-a-catalog/)）。

#### v1.0



```typescript
// stat-card.api.ts
import {z} from 'zod';
import {type ComponentApi} from '@a2ui/web_core';
import {DynamicStringSchema} from '@a2ui/web_core/v1_0';

export const StatCardApi = {
  name: 'StatCard',
  schema: z.object({
    label: DynamicStringSchema,
    value: DynamicStringSchema,
  }),
} satisfies ComponentApi;
```



#### v0.9.1



```typescript
// stat-card.api.ts
import {z} from 'zod';
import {type ComponentApi, DynamicStringSchema} from '@a2ui/web_core/v0_9';

export const StatCardApi = {
  name: 'StatCard',
  schema: z.object({
    label: DynamicStringSchema,
    value: DynamicStringSchema,
  }),
} satisfies ComponentApi;
```



## 第 2 步：构建自定义元素

继承以 `typeof StatCardApi` 参数化的 `A2uiLitElement`，从 `this.controller.props` 读取已解析的值，并导出一个将 API 与 `tagName` 和 `element` 配对的 `WebComponentImplementation`。

根据 W3C 自定义元素规范，HTML 自定义元素 `tagName` 值（例如 `'a2ui-stat-card'`）需要包含连字符。相比之下，A2UI v1.0 界面面组件在 JSON 载荷中的 `id` 值必须是有效的 Unicode 标识符（[UAX #31](https://www.unicode.org/reports/tr31/)），例如 `'revenue_card'` 或 `'revenueCard'`，不能包含连字符。

#### v1.0



```typescript
// stat-card.ts
import {css, html} from 'lit';
import {A2uiLitElement, type WebComponentImplementation} from '@a2ui/web_core/universal';
import {StatCardApi} from './stat-card.api.js';

export class StatCardElement extends A2uiLitElement<typeof StatCardApi> {
  static override styles = css`
    :host {
      display: block;
      padding: 16px;
      border: 1px solid var(--border-color, #e2e8f0);
      border-radius: 8px;
    }
    .label {
      font-size: 0.875rem;
      color: #64748b;
    }
    .value {
      font-size: 1.5rem;
      font-weight: 700;
    }
  `;

  protected override readonly api = StatCardApi;

  override render() {
    const {label, value} = this.controller.props;
    return html`
      <div class="label">${typeof label === 'string' ? label : ''}</div>
      <div class="value">${typeof value === 'string' ? value : ''}</div>
    `;
  }
}

export const statCardComponent: WebComponentImplementation<typeof StatCardApi.schema> = {
  ...StatCardApi,
  tagName: 'a2ui-stat-card',
  element: StatCardElement,
};
```



#### v0.9.1



```typescript
// stat-card.ts
import {css, html} from 'lit';
import {A2uiLitElement, type WebComponentImplementation} from '@a2ui/web_core/v0_9/universal';
import {StatCardApi} from './stat-card.api.js';

export class StatCardElement extends A2uiLitElement<typeof StatCardApi> {
  static override styles = css`
    :host {
      display: block;
      padding: 16px;
      border: 1px solid var(--border-color, #e2e8f0);
      border-radius: 8px;
    }
    .label {
      font-size: 0.875rem;
      color: #64748b;
    }
    .value {
      font-size: 1.5rem;
      font-weight: 700;
    }
  `;

  protected override readonly api = StatCardApi;

  override render() {
    const {label, value} = this.controller.props;
    return html`
      <div class="label">${label}</div>
      <div class="value">${value}</div>
    `;
  }
}

export const statCardComponent: WebComponentImplementation<typeof StatCardApi.schema> = {
  ...StatCardApi,
  tagName: 'a2ui-stat-card',
  element: StatCardElement,
};
```



## 第 3 步：在应用中注册组件

将 `statCardComponent` 与可选的 Basic Catalog 组件（或你自己的自定义组件集）一起添加到组件目录中，并将该组件目录传递给框架的渲染器。宿主渲染器在挂载界面面时会自动在 `customElements` 中注册 `a2ui-stat-card`。

#### Lit



```typescript
import {html, render} from 'lit';
import '@a2ui/lit';
import {Catalog, MessageProcessor} from '@a2ui/web_core';
import {BASIC_FUNCTIONS, basicCatalog} from '@a2ui/web_core/catalogs/basic/v1';
import {statCardComponent} from './stat-card.js';

const analyticsCatalog = new Catalog(
  'https://example.com/catalogs/analytics/v1/catalog.json',
  '1.0',
  [...basicCatalog.components.values(), statCardComponent],
  BASIC_FUNCTIONS,
);

export const processor = new MessageProcessor([analyticsCatalog], undefined, {
  outboundListener: message => {
    console.log('Outbound:', message);
  },
  unifiedOutbound: true,
});

processor.onSurfaceCreated(surface => {
  render(html`<a2ui-surface .surface=${surface}></a2ui-surface>`, document.body);
});
```



#### React



```tsx
import {useEffect, useMemo, useState} from 'react';
import {A2uiSurface, type ReactCatalogComponent} from '@a2ui/react';
import {Catalog, MessageProcessor, type SurfaceModel} from '@a2ui/web_core';
import {BASIC_FUNCTIONS, basicCatalog} from '@a2ui/web_core/catalogs/basic/v1';
import {statCardComponent} from './stat-card.js';

const analyticsCatalog = new Catalog<ReactCatalogComponent>(
  'https://example.com/catalogs/analytics/v1/catalog.json',
  '1.0',
  [...basicCatalog.components.values(), statCardComponent],
  BASIC_FUNCTIONS,
);

export function App() {
  const [surface, setSurface] = useState<SurfaceModel<ReactCatalogComponent>>();
  const processor = useMemo(
    () =>
      new MessageProcessor([analyticsCatalog], undefined, {
        outboundListener: message => console.log('Outbound:', message),
        unifiedOutbound: true,
      }),
    [],
  );

  useEffect(() => {
    const sub = processor.onSurfaceCreated(setSurface);
    return () => sub.unsubscribe();
  }, [processor]);

  return surface ? <A2uiSurface surface={surface} /> : null;
}
```



#### Angular



```typescript
import {ApplicationConfig, Component} from '@angular/core';
import {
  AngularCatalog,
  BASIC_COMPONENTS,
  BASIC_FUNCTIONS,
  SurfaceComponent,
  provideA2UI,
} from '@a2ui/angular';
import {statCardComponent} from './stat-card.js';

const analyticsCatalog = new AngularCatalog(
  'https://example.com/catalogs/analytics/v1/catalog.json',
  '1.0',
  [...BASIC_COMPONENTS, statCardComponent],
  BASIC_FUNCTIONS,
);

export const appConfig: ApplicationConfig = {
  providers: [
    provideA2UI({
      catalogs: [analyticsCatalog],
      processorOptions: {
        outboundListener: message => console.log('Outbound:', message),
        unifiedOutbound: true,
      },
    }),
  ],
};

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [SurfaceComponent],
  // SurfaceComponent from @a2ui/angular uses 'a2ui-v09-surface' in both v1.0 and v0.9.1.
  template: `<a2ui-v09-surface surfaceId="main" />`,
})
export class AppComponent {}
```



如果你的应用面向 v0.9.1，请将 `'0.9'` 作为组件目录版本传入，并从 `'@a2ui/angular/v0_9'` 导入 `'@a2ui/lit/v0_9'`、`'@a2ui/react/v0_9'`、`'@a2ui/web_core/v0_9'`、`'@a2ui/web_core/v0_9/basic_catalog'` 或 `provideA2Ui(...)`。有关智能体传输设置，请参见[如何将 A2UI 集成到客户端](/guides/client-integration/)。

当你的智能体流式传输界面面创建、数据模型和组件消息时，宿主渲染器会使用已解析的属性挂载 `<a2ui-stat-card>`：

#### v1.0



```json
[
  {
    "version": "1.0",
    "createSurface": {
      "surfaceId": "main",
      "catalogId": "https://example.com/catalogs/analytics/v1/catalog.json",
      "dataModel": {
        "monthlyRevenue": "$12,400"
      }
    }
  },
  {
    "version": "1.0",
    "updateComponents": {
      "surfaceId": "main",
      "components": [
        {
          "id": "root",
          "component": "StatCard",
          "label": "Monthly revenue",
          "value": {"@path": "/monthlyRevenue"}
        }
      ]
    }
  }
]
```



#### v0.9.1



```json
[
  {
    "version": "v0.9",
    "createSurface": {
      "surfaceId": "main",
      "catalogId": "https://example.com/catalogs/analytics/v1/catalog.json"
    }
  },
  {
    "version": "v0.9",
    "updateDataModel": {
      "surfaceId": "main",
      "path": "/monthlyRevenue",
      "value": "$12,400"
    }
  },
  {
    "version": "v0.9",
    "updateComponents": {
      "surfaceId": "main",
      "components": [
        {
          "id": "root",
          "component": "StatCard",
          "label": "Monthly revenue",
          "value": {"path": "/monthlyRevenue"}
        }
      ]
    }
  }
]
```



## 已解析的属性类型

`@a2ui/lit` 从 `@a2ui/web_core/universal` 重新导出 `A2uiLitElement`，因此通用组件和 [`@a2ui/lit` 自定义组件](https://github.com/a2ui-project/a2ui/blob/main/typescript/renderers/lit/README.md) 以相同方式访问 `this.controller.props` 上已解析的模式属性：

- **操作**（`ActionSchema` / [`Action`](/specification/v1.0/schemas/#common_types.json/$defs/Action)）：解析为异步 `() => Promise<void>` 回调（`props.action?.()`），该回调派发智能体 `event` 或执行组件目录 `functionCall`（参见[操作和函数](/concepts/actions-and-functions/)）。
- **子组件**（`ChildSchema` / [`ComponentId`](/specification/v1.0/schemas/#common_types.json/$defs/ComponentId) 和 `ChildListSchema` / [`ChildList`](/specification/v1.0/schemas/#common_types.json/$defs/ChildList)）：解析为子引用或引用数组。将每个条目传递给 `render()` 内的 `this.renderNode(ref)`，以挂载 Basic Catalog、通用组件或原生 React 和 Angular 子组件。
- **双向数据绑定**（`DynamicStringSchema`、`DynamicNumberSchema`、`DynamicBooleanSchema`、`DynamicStringListSchema`、`DynamicValueSchema` / [`DynamicValue`](/specification/v1.0/schemas/#common_types.json/$defs/DynamicValue)）：生成一个 `props.set<CapitalizedProp>(nextValue)` setter（例如 `props.setValue(e.target.value)`），用于写入界面面 `DataModel` 中绑定的 JSON Pointer（v1.0 中为 `@path`，v0.9.1 中为 `path`）（参见[数据模型和数据绑定](/concepts/data-binding/)）。
- **验证检查**（`z.object({...}).merge(CheckableSchema)` / [`Checkable`](/specification/v1.0/schemas/#common_types.json/$defs/Checkable)）：响应式地评估 `@checks` 规则（v0.9.1 中为 `checks`），并填充 `props.isValid`（`boolean`）和 `props.validationErrors`（`string[]`）。将 `aria-invalid` 和 `aria-describedby` 绑定到内部输入控件上，而不是 `role="alert"`，这样初始验证检查就不会在挂载时触发未经请求的屏幕阅读器播报。

## 高级主题

### Light DOM、Shadow DOM 和宿主 CSS 主题化

与标准的 `LitElement` 不同，`A2uiLitElement` 默认渲染到 Light DOM 中（`createRenderRoot()` 返回 `this`），因此宿主应用的全局样式表、设计系统和工具类（例如 Tailwind CSS）可以直接应用于你的组件内部。`A2uiLitElement.adoptLightDomStyles()` 在连接时仍会应用 `static override styles`：它将 `:host` 选择器重写为自定义元素的标签名，用该标签名为后代规则添加前缀以防止样式泄漏，并将作用域化的 `CSSStyleSheet` 一次性采用到外层 `Document` 或 `ShadowRoot` 中。

你可以使用 CSS 自定义属性从宿主应用为组件设置主题：

#### Lit

在外层 Lit 组件的 `static override styles` 中（或在全局样式表中的 `:root` 上）设置自定义属性：



```typescript
static override styles = css`
  a2ui-stat-card {
    --border-color: #3b82f6;
  }
`;
```



#### React

在应用样式表（例如 `App.css`）中设置自定义属性：



```css
a2ui-stat-card {
  --border-color: #3b82f6;
}
```



> **注意**
  `@a2ui/react` 将每个原生 `ReactComponentImplementation` 组件目录条目包装在一个 `<a2ui-react-<name>>` 自定义元素中，使用小写的组件名称（例如 `<a2ui-react-mybadge>`）。如果两个不同的实现共享同一名称，后出现的条目会获得数字后缀（`-2`、`-3` 等）。通用 `WebComponentImplementation` 条目已经提供 `tagName` 和 `element`，因此它们直接渲染，无需 `<a2ui-react-*>` 包装器。

连接时，包装器会在自身上设置 `display: contents`。在 Web 组件容器（例如 Lit `Row` 或 `Column`）内部，`@a2ui/react` 通过 portal 渲染 React 输出。`display: contents` 规则会将包装器从 CSS 布局盒中省略，但该元素仍保留在 DOM 树中。诸如 `.row > .my-badge` 的直接子选择器不会跨组件边界匹配，DOM 测试查询仍会看到 `<a2ui-react-<name>>`。请使用后代选择器（`.row .my-badge`）或直接定位宿主元素标签。#### Angular

在全局 `styles.css` 中设置自定义属性（Angular 默认的模拟视图封装会将组件规则的作用域限制在动态创建的元素之外）：



```css
a2ui-stat-card {
  --border-color: #3b82f6;
}
```



如果你的组件需要样式封装或原生 `<slot>` 投影，请通过覆盖 `createRenderRoot()` 来选择启用 Shadow DOM：



```typescript
override createRenderRoot() {
  return this.attachShadow({mode: 'open'});
}
```



### 跨协议版本共享同一个元素

单个 `A2uiLitElement` 子类可以同时为 v1.0 和 v0.9.1 的组件目录提供支持，而无需复制元素类：

1. 不要在类上设置 `protected readonly api`，而不是为其分配某个版本的 schema。当 `this.api` 缺失时，`createController()` 会从渲染该元素的组件目录条目中读取 `ComponentApi`（即 `this.node.impl`，或者在使用已弃用的 `context` 属性挂载时，通过组件目录查找 `this.context.componentModel.type`）。
2. 用受支持的 API 类型的联合类型来参数化 `A2uiLitElement`，并在 `render()` 内部收窄联合类型的 prop 值。
3. 在元素类上声明 `static readonly tagName`，并通过将每个版本的 `ComponentApi` 与 `tagName` 和 `element` 一起展开，为每个组件目录版本导出一个 `WebComponentImplementation`。



```typescript
// stat-card.shared.ts
import {html} from 'lit';
import {A2uiLitElement, type WebComponentImplementation} from '@a2ui/web_core/universal';
import {StatCardApi as StatCardApiV1} from './stat-card.v1.api.js';
import {StatCardApi as StatCardApiV09} from './stat-card.v09.api.js';

type SupportedStatCardApi = typeof StatCardApiV1 | typeof StatCardApiV09;

export class StatCardElement extends A2uiLitElement<SupportedStatCardApi> {
  static readonly tagName = 'a2ui-stat-card';

  override render() {
    const {label, value} = this.controller.props;
    return html`
      <div class="label">${typeof label === 'string' ? label : ''}</div>
      <div class="value">${typeof value === 'string' ? value : ''}</div>
    `;
  }
}

export const statCardComponentV1: WebComponentImplementation<typeof StatCardApiV1.schema> = {
  ...StatCardApiV1,
  tagName: StatCardElement.tagName,
  element: StatCardElement,
};

export const statCardComponentV09: WebComponentImplementation<typeof StatCardApiV09.schema> = {
  ...StatCardApiV09,
  tagName: StatCardElement.tagName,
  element: StatCardElement,
};
```



`registerUniversalElement` 允许在同一个 `tagName` 下多次注册同一个构造函数，因此两个组件目录可以共存于同一页面。在已定义的 `tagName` 下注册一个不同的、无关的类会抛出 `Custom element tag name collision` 错误，因此第 2 步中的两个按版本区分的类无法共享同一页面。

### 不使用 Lit 编写通用组件

Lit 简化了模板，但渲染器契约并不依赖 Lit。任何继承 `HTMLElement` 并实现 `A2uiWebComponentElement` 的类都可以在 Lit、React 和 Angular 中工作。下面的元素从 `@a2ui/web_core` 和 `@a2ui/web_core/universal/host` 导入，而这些模块并不导入 Lit。它的 `ComponentApi` 文件仍然从 `@a2ui/web_core/v1_0` 或 `@a2ui/web_core/v0_9` 导入 schema 辅助函数，而这些模块（连同 `@a2ui/web_core/universal` 和 `@a2ui/web_core/v0_9/universal`）确实导入了 Lit。要编写该元素：

1. 继承 `HTMLElement` 并实现 `A2uiWebComponentElement`，提供一个 `node` getter 和 setter，接受来自宿主渲染器的 `ComponentNode`，当重新分配同一个节点时提前返回。Lit、React 和 Angular 在挂载已解析的节点时会分配 `node`（而不是已弃用的 `context` 属性）。
2. 当通过 `node` 连接时，使用 `effect()` 和 `getValue()` 订阅 `node.props`，并在受保护的微任务中调度 DOM 渲染，以便在连接期间读取子信号时不会附加到父 effect 上。
3. 在 `disconnectedCallback()` 中以及当 `node` 发生变化而重新绑定之前，调用 `effect()` 清理函数。
4. 对于每个已解析的子 `ComponentNode`，当 `isWebComponentImplementation(impl)` 为 true 时使用 `registerUniversalElement` 注册该元素，分配 `el.node = child`，使用 `insertBefore` 和 `remove` 就地协调子元素（避免使用 `replaceChildren`，它会分离并销毁被复用的子宿主组件），并调用 `dispatchA2uiElementConnected(el)`，以便宿主渲染器能够观察到手动创建的子元素。
5. 导出一个 `WebComponentImplementation`，将元素与你的 v1.0 或 v0.9.1 `ComponentApi`（按第 1 步定义）以及 `tagName` 配对。

下面的示例为具有 `label`、`value` 和可选 `children` 属性的 `StatBadgeApi` schema 实现了 `StatBadgeElement`，并且可以不加修改地与 v1.0 和 v0.9.1 组件目录一起工作。按 `child.instanceId` 缓存子元素可以在同一列表位置的就地数据更新中复用 DOM 节点（`instanceId` 是按位置的，因此数组插入或重新排序可能会重新映射位置）：



```typescript
// stat-badge.ts
import {
  type ComponentNode,
  type NodeProps,
  ResolvedBinding,
  effect,
  getValue,
  isComponentNode,
} from '@a2ui/web_core';
import {
  type A2uiWebComponentElement,
  type WebComponentImplementation,
  dispatchA2uiElementConnected,
  isWebComponentImplementation,
  registerUniversalElement,
} from '@a2ui/web_core/universal/host';
import {StatBadgeApi} from './stat-badge.api.js';

function unwrapValue(value: unknown): unknown {
  return value instanceof ResolvedBinding ? value.value : value;
}

export class StatBadgeElement extends HTMLElement implements A2uiWebComponentElement {
  private currentNode?: ComponentNode;
  private stopEffect?: () => void;
  private readonly labelEl = document.createElement('span');
  private readonly childElements = new Map<string, A2uiWebComponentElement>();

  get node(): ComponentNode | undefined {
    return this.currentNode;
  }

  set node(node: ComponentNode | undefined) {
    if (node === this.currentNode) return;
    this.currentNode = node;
    this.bind();
  }

  connectedCallback() {
    this.bind();
  }

  disconnectedCallback() {
    this.unbind();
  }

  private bind() {
    this.unbind();
    const node = this.currentNode;
    if (!node || !this.isConnected) return;
    let active = true;
    let pending = false;
    let latestProps: NodeProps | undefined;
    const stop = effect(() => {
      latestProps = getValue(node.props);
      if (pending) return;
      pending = true;
      queueMicrotask(() => {
        pending = false;
        if (active && latestProps !== undefined && this.isConnected && this.currentNode === node) {
          this.render(latestProps);
        }
      });
    });
    this.stopEffect = () => {
      active = false;
      stop();
    };
  }

  private unbind() {
    this.stopEffect?.();
    this.stopEffect = undefined;
  }

  private render(props: NodeProps) {
    const rawLabel = unwrapValue(props['label']);
    const rawValue = unwrapValue(props['value']);
    const label = typeof rawLabel === 'string' ? rawLabel : '';
    const value = typeof rawValue === 'string' ? rawValue : '';
    this.labelEl.textContent = `${label}: ${value}`;

    const rawChildren = unwrapValue(props['children']);
    const childNodes = Array.isArray(rawChildren) ? rawChildren.filter(isComponentNode) : [];
    const elements = this.renderChildren(childNodes);
    this.reconcileChildren([this.labelEl, ...elements]);
    for (const el of elements) {
      dispatchA2uiElementConnected(el);
    }
  }

  private reconcileChildren(nextNodes: Node[]) {
    let cursor: ChildNode | null = this.firstChild;
    for (const next of nextNodes) {
      if (cursor === next) {
        cursor = cursor.nextSibling;
      } else {
        this.insertBefore(next, cursor);
      }
    }
    while (cursor) {
      const toRemove = cursor;
      cursor = cursor.nextSibling;
      toRemove.remove();
    }
  }

  private renderChildren(children: ComponentNode[]): A2uiWebComponentElement[] {
    const activeKeys = new Set<string>();
    const elements: A2uiWebComponentElement[] = [];
    for (const child of children) {
      if (child.isPlaceholder || child.disposed) continue;
      const impl = child.impl as Partial<WebComponentImplementation> | undefined;
      const tagName = impl?.tagName;
      if (!tagName) continue;
      if (isWebComponentImplementation(impl)) {
        registerUniversalElement(impl);
      }
      activeKeys.add(child.instanceId);
      let el = this.childElements.get(child.instanceId);
      if (!el || el.localName !== tagName) {
        el = document.createElement(tagName) as A2uiWebComponentElement;
        this.childElements.set(child.instanceId, el);
      }
      el.node = child;
      elements.push(el);
    }
    for (const key of this.childElements.keys()) {
      if (!activeKeys.has(key)) {
        this.childElements.delete(key);
      }
    }
    return elements;
  }
}

export const statBadgeComponent: WebComponentImplementation<typeof StatBadgeApi.schema> = {
  ...StatBadgeApi,
  tagName: 'a2ui-stat-badge',
  element: StatBadgeElement,
};
```
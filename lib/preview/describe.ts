import type { OptionPreview } from '@/lib/schemas';

function numberProp(props: OptionPreview['props'], key: string, fallback = 0): number {
  const value = props[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function textProp(props: OptionPreview['props'], key: string, fallback = ''): string {
  const value = props[key];
  return typeof value === 'string' ? value : fallback;
}

export function describeOption(preview: OptionPreview): string {
  const { component, props } = preview;
  const variant = textProp(props, 'variant');
  const count = numberProp(props, 'items');

  switch (component) {
    case 'nav':
      if (variant === 'dropdown') {
        return `A dropdown menu with ${count} links, including a dropdown under ${textProp(props, 'dropdownOn', 'Example')} with ${numberProp(props, 'subItems')} submenu links.`;
      }
      if (variant === 'mega') {
        return `A mega menu with ${count} links across ${numberProp(props, 'columns')} columns${props.search === true ? ' and a search field' : ''}.`;
      }
      return `A simple menu with ${count} links.`;
    case 'form': {
      const fields = Array.isArray(props.fields) ? props.fields : [];
      return `A ${variant} contact form with ${fields.length} fields.`;
    }
    case 'pageTabs': {
      const pages = numberProp(props, 'count');
      return `A ${variant} page layout with ${pages} ${pages === 1 ? 'page' : 'pages'}.`;
    }
    case 'blog': {
      const posts = numberProp(props, 'posts');
      if (variant === 'none') return 'No blog is included (none).';
      if (variant === 'categories') return `A blog with ${posts} example posts, ${numberProp(props, 'categories')} categories, and search.`;
      return `A simple blog list with ${posts} example posts.`;
    }
    case 'shop': {
      const products = numberProp(props, 'products');
      if (variant === 'none') return 'No shop is included (none).';
      if (variant === 'checkout') return `A shop with ${products} example products, a cart, and checkout.`;
      return `A catalogue with ${products} example products and no payments.`;
    }
    case 'hero':
      return variant === 'image'
        ? 'An image placeholder with a headline and button.'
        : 'A simple text introduction with a button.';
  }
}

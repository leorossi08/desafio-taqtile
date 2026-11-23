import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SafeMarkdown } from './safe-markdown.component';

describe('SafeMarkdown', () => {
  it('renders headings, bold, italic and inline code', () => {
    render(<SafeMarkdown source={'# Título\n\nUm **forte**, um *itálico* e `código`.'} />);

    expect(screen.getByRole('heading', { name: 'Título' })).toBeInTheDocument();
    expect(screen.getByText('forte').tagName).toBe('STRONG');
    expect(screen.getByText('itálico').tagName).toBe('EM');
    expect(screen.getByText('código').tagName).toBe('CODE');
  });

  it('renders unordered and ordered lists', () => {
    const { container } = render(<SafeMarkdown source={'- um\n- dois\n\n1. primeiro\n2. segundo'} />);

    expect(container.querySelectorAll('ul > li')).toHaveLength(2);
    expect(container.querySelectorAll('ol > li')).toHaveLength(2);
  });

  it('renders https links safely in a new tab', () => {
    render(<SafeMarkdown source="Veja [a doc](https://example.com/doc)." />);

    const link = screen.getByRole('link', { name: 'a doc' });
    expect(link).toHaveAttribute('href', 'https://example.com/doc');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('blocks javascript: and data: links, rendering only their text', () => {
    render(<SafeMarkdown source="[clique](javascript:alert(1)) e [x](data:text/html,hi)" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('clique')).toBeInTheDocument();
  });

  it('never injects raw HTML: tags are shown as inert text', () => {
    const { container } = render(<SafeMarkdown source={'<img src=x onerror=alert(1)> <script>alert(1)</script>'} />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container).toHaveTextContent('<img src=x onerror=alert(1)>');
  });
});

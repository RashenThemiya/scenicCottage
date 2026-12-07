import { Children, useEffect } from "react";

export default function Head({ children }) {
  useEffect(() => {
    const elements = Children.toArray(children);
    const title = elements.find((child) => child?.type === "title");
    if (title?.props?.children) document.title = title.props.children;
    const added = [];
    for (const child of elements) {
      if (!['meta', 'link', 'script'].includes(child?.type)) continue;
      const element = document.createElement(child.type);
      for (const [name, value] of Object.entries(child.props)) {
        if (name === 'children' || name === 'dangerouslySetInnerHTML' || value == null) continue;
        element.setAttribute(name === 'className' ? 'class' : name, value);
      }
      if (child.type === 'script' && child.props.type === 'application/ld+json') {
        element.textContent = child.props.dangerouslySetInnerHTML?.__html || '';
      }
      if (child.type === 'meta' && child.props.name === 'description') {
        element.dataset.pageDescription = 'true';
      }
      document.head.appendChild(element);
      added.push(element);
    }
    return () => added.forEach(element => element.remove());
  }, [children]);
  return null;
}

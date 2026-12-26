/** Reorder the two existing keyed controls without cloning players or controls. */
export function orderStudioSteps(children, enabled, stepOf) {
  if (!enabled) return children;
  const find = step => children.filter(child => stepOf(child) === step);
  const topic = find("topic");
  const format = find("format");
  const styles = find("styles");
  if (topic.length !== 1 || format.length !== 1 || styles.length !== 1) return children;
  return children.flatMap(child => {
    if (child === topic[0]) return [child, format[0], styles[0]];
    return child === format[0] || child === styles[0] ? [] : [child];
  });
}

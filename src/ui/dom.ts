/** Anything that can look up an element by ID: a `Document` or a `DocumentFragment`. */
export type IdRoot = NonElementParentNode;

/**
 * Returns the element with the given ID, checked to be an instance of `type`.
 *
 * Throws an `Error` naming the ID if the element is missing, or naming the ID, the element
 * found and the expected type if it is the wrong kind of element. Use this instead of
 * `getElementById(...)!`, so broken markup fails loudly and says where.
 */
export function getById<T extends Element>(root: IdRoot, id: string, type: new () => T): T {
  const element = root.getElementById(id);
  if (element === null) {
    throw new Error(`No element with id "${id}" found.`);
  }
  if (!(element instanceof type)) {
    throw new Error(
      `Element #${id} is a <${element.localName}>, expected ${type.name}.`,
    );
  }
  return element;
}

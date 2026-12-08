export function decodeDocumentEntity(value) {
    const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    const name = value.slice(1, -1);
    if (Object.hasOwn(named, name)) return named[name];
    const numeric = name.match(/^#(?:x([\da-f]+)|(\d+))$/i);
    if (!numeric) return null;
    const point = parseInt(numeric[1] || numeric[2], numeric[1] ? 16 : 10);
    if (point <= 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return null;
    return String.fromCodePoint(point);
}

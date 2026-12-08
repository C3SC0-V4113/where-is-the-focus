import type { RingVerdictRow } from './ring-verdict';

type RingRowCopy = {
  contrast: string;
  between: string;
  and: string;
  contrastOk: string;
  contrastWarn: string;
  contrastBad: string;
  width: string;
  widthOk: string;
  widthWarn: string;
  dashed: string;
  dotted: string;
  photoStyle: string;
  flatStyle: string;
};

export function formatRingRowText(row: RingVerdictRow, text: RingRowCopy) {
  if (row.kind === 'contrast') {
    const value =
      row.state === 'warn'
        ? `${text.contrast}: ${text.between} ${row.minimum.toFixed(1)}:1 ${text.and} ${row.maximum.toFixed(1)}:1`
        : `${text.contrast}: ${row.minimum.toFixed(1)}:1`;
    const description =
      row.state === 'ok'
        ? text.contrastOk
        : row.state === 'warn'
          ? text.contrastWarn
          : text.contrastBad;
    return `${value}. ${description[0]!.toUpperCase()}${description.slice(1)}.`;
  }
  if (row.kind === 'width') {
    const description = row.state === 'ok' ? text.widthOk : text.widthWarn;
    return `${text.width}: ${row.value}px. ${description[0]!.toUpperCase()}${description.slice(1)}.`;
  }
  const name = row.style === 'dashed' ? text.dashed : text.dotted;
  const description = row.state === 'warn' ? text.photoStyle : text.flatStyle;
  return `${name}. ${description[0]!.toUpperCase()}${description.slice(1)}.`;
}

/**
 * Shared helpers for structured quotation metadata, tender classification,
 * and backward-compatible parsing of legacy [QUOTATION_DOC:...] / [TENDER_META:...] tags.
 */

const QUOTATION_DOC_REGEX = /^\[QUOTATION_DOC:(.*?)\]\n?([\s\S]*)$/;
const TENDER_META_REGEX = /^\[TENDER_META:(.*?)\]\n?([\s\S]*)$/;

const toCleanString = (val) => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
};

/**
 * Parse legacy encoded prefixes from description if present.
 */
const parseLegacyDescription = (rawDescription) => {
  const raw = typeof rawDescription === 'string' ? rawDescription : '';

  if (raw.startsWith('[QUOTATION_DOC:')) {
    const match = raw.match(QUOTATION_DOC_REGEX);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        const isTender = Boolean(meta?.isTender);
        return {
          hadLegacyTag: true,
          docMeta: meta && typeof meta === 'object' ? meta : null,
          quotationType: isTender ? 'TENDERING' : 'NORMAL',
          tenderNumber: toCleanString(meta?.tenderNumber),
          tenderDepartment: toCleanString(meta?.tenderDepartment),
          tenderSubmissionDeadline: toCleanString(meta?.tenderSubmissionDeadline),
          tenderEmdAmount: toCleanString(meta?.tenderEmdAmount),
          cleanDescription: match[2] || '',
        };
      } catch {
        // Fall through on malformed JSON
      }
    }
  }

  if (raw.startsWith('[TENDER_META:')) {
    const match = raw.match(TENDER_META_REGEX);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        return {
          hadLegacyTag: true,
          docMeta: null,
          quotationType: 'TENDERING',
          tenderNumber: toCleanString(meta?.tenderNo),
          tenderDepartment: toCleanString(meta?.dept),
          tenderSubmissionDeadline: toCleanString(meta?.deadline),
          tenderEmdAmount: toCleanString(meta?.emd),
          cleanDescription: match[2] || '',
        };
      } catch {
        // Fall through on malformed JSON
      }
    }
  }

  return {
    hadLegacyTag: false,
    docMeta: null,
    quotationType: raw.includes('[TENDER:') ? 'TENDERING' : 'NORMAL',
    tenderNumber: null,
    tenderDepartment: null,
    tenderSubmissionDeadline: null,
    tenderEmdAmount: null,
    cleanDescription: raw,
  };
};

/**
 * Normalize incoming create/update payload into structured DB columns.
 * Transparently upgrades legacy payloads if [QUOTATION_DOC:...] is passed in description.
 */
const normalizeQuotationWriteData = (data, { isUpdate = false } = {}) => {
  const result = {};
  const hasDescription = data.description !== undefined;
  const legacy = hasDescription ? parseLegacyDescription(data.description) : null;

  if (hasDescription) {
    result.description = legacy.hadLegacyTag ? legacy.cleanDescription : data.description;
  }

  const resolvedDocMeta =
    data.documentMeta !== undefined
      ? data.documentMeta
      : legacy?.hadLegacyTag
        ? legacy.docMeta
        : undefined;

  if (resolvedDocMeta !== undefined) {
    result.documentMeta = resolvedDocMeta;
  }

  const explicitType =
    data.quotationType !== undefined
      ? data.quotationType
      : resolvedDocMeta && typeof resolvedDocMeta === 'object' && resolvedDocMeta.isTender !== undefined
        ? resolvedDocMeta.isTender
          ? 'TENDERING'
          : 'NORMAL'
        : legacy?.hadLegacyTag
          ? legacy.quotationType
          : undefined;

  if (explicitType !== undefined) {
    result.quotationType = String(explicitType).toUpperCase() === 'TENDERING' ? 'TENDERING' : 'NORMAL';
  } else if (!isUpdate) {
    result.quotationType = 'NORMAL';
  }

  const pickField = (key, metaKey, legacyKey) => {
    if (data[key] !== undefined) {
      result[key] = toCleanString(data[key]);
    } else if (resolvedDocMeta && typeof resolvedDocMeta === 'object' && resolvedDocMeta[metaKey] !== undefined) {
      result[key] = toCleanString(resolvedDocMeta[metaKey]);
    } else if (legacy?.hadLegacyTag && legacy[legacyKey] !== undefined) {
      result[key] = legacy[legacyKey];
    }
  };

  pickField('tenderNumber', 'tenderNumber', 'tenderNumber');
  pickField('tenderDepartment', 'tenderDepartment', 'tenderDepartment');
  pickField('tenderSubmissionDeadline', 'tenderSubmissionDeadline', 'tenderSubmissionDeadline');
  pickField('tenderEmdAmount', 'tenderEmdAmount', 'tenderEmdAmount');

  // Keep documentMeta tender flags aligned if both are present
  if (result.documentMeta && typeof result.documentMeta === 'object') {
    const isTender = result.quotationType
      ? result.quotationType === 'TENDERING'
      : Boolean(result.documentMeta.isTender);
    result.documentMeta = {
      ...result.documentMeta,
      isTender,
      ...(result.tenderNumber !== undefined ? { tenderNumber: result.tenderNumber || '' } : {}),
      ...(result.tenderDepartment !== undefined ? { tenderDepartment: result.tenderDepartment || '' } : {}),
      ...(result.tenderSubmissionDeadline !== undefined
        ? { tenderSubmissionDeadline: result.tenderSubmissionDeadline || '' }
        : {}),
      ...(result.tenderEmdAmount !== undefined ? { tenderEmdAmount: result.tenderEmdAmount || '' } : {}),
    };
  }

  return result;
};

/**
 * Extract structured metadata from a persisted Quotation row,
 * preferring dedicated DB columns and falling back to legacy description tags.
 */
const extractQuotationMetadata = (quotation = {}) => {
  const legacy = parseLegacyDescription(quotation.description);
  const columnMeta =
    quotation.documentMeta &&
    typeof quotation.documentMeta === 'object' &&
    !Array.isArray(quotation.documentMeta) &&
    Object.keys(quotation.documentMeta).length > 0
      ? quotation.documentMeta
      : null;

  const docMeta = columnMeta || legacy.docMeta;
  const quotationType =
    quotation.quotationType === 'TENDERING' ||
    docMeta?.isTender ||
    (!quotation.quotationType && legacy.quotationType === 'TENDERING')
      ? 'TENDERING'
      : 'NORMAL';

  return {
    quotationType,
    isTender: quotationType === 'TENDERING',
    tenderNumber: quotation.tenderNumber || docMeta?.tenderNumber || legacy.tenderNumber || '',
    tenderDepartment: quotation.tenderDepartment || docMeta?.tenderDepartment || legacy.tenderDepartment || '',
    tenderSubmissionDeadline:
      quotation.tenderSubmissionDeadline || docMeta?.tenderSubmissionDeadline || legacy.tenderSubmissionDeadline || '',
    tenderEmdAmount: quotation.tenderEmdAmount || docMeta?.tenderEmdAmount || legacy.tenderEmdAmount || '',
    docMeta,
    cleanDescription: legacy.hadLegacyTag ? legacy.cleanDescription : quotation.description || '',
  };
};

module.exports = {
  parseLegacyDescription,
  normalizeQuotationWriteData,
  extractQuotationMetadata,
};

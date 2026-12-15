import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const input_filename = readdirSync('/input')[0];
const file_path = '/output/'.concat(input_filename.slice(0, -3), '.out');

const input_data = JSON.parse(readFileSync('/input/' + input_filename, 'utf8'));

const QUOTE_REGEX = /["\n\r,]/;

function escape_cell(val) {
    if (typeof val === 'string') {
        if (QUOTE_REGEX.test(val)) {
            let out = '"';
            let start = 0;
            for (let i = 0; i < val.length; i++) {
                if (val.charCodeAt(i) === 34) { // double quote
                    out += val.slice(start, i + 1) + '"';
                    start = i + 1;
                }
            }
            return out + val.slice(start) + '"';
        }
        return val;
    }
    const s = JSON.stringify(val);
    if (QUOTE_REGEX.test(s)) {
        let out = '"';
        let start = 0;
        for (let i = 0; i < s.length; i++) {
            if (s.charCodeAt(i) === 34) {
                out += s.slice(start, i + 1) + '"';
                start = i + 1;
            }
        }
        return out + s.slice(start) + '"';
    }
    return s;
}

const column_map = Object.create(null);
const column_names = [];
const flat_indices = [];
const flat_texts = [];
const row_starts = [0];

function walk(obj, prefix) {
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = obj[k];
        const full_key = prefix + k;
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
            walk(v, full_key + '.');
        } else {
            let col_idx = column_map[full_key];
            if (col_idx === undefined) {
                col_idx = column_names.length;
                column_map[full_key] = col_idx;
                column_names.push(full_key);
            }
            flat_indices.push(col_idx);
            
            if (v === null) {
                flat_texts.push('');
            } else if (typeof v === 'boolean' || typeof v === 'number') {
                flat_texts.push('' + v);
            } else {
                flat_texts.push(escape_cell(v));
            }
        }
    }
}

for (let i = 0; i < input_data.length; i++) {
    walk(input_data[i], '');
    row_starts.push(flat_indices.length);
}

const sorted_names = column_names.slice().sort();
const mapping = new Int32Array(column_names.length);
for (let i = 0; i < sorted_names.length; i++) {
    mapping[column_map[sorted_names[i]]] = i;
}

const header_parts = new Array(sorted_names.length);
for (let i = 0; i < sorted_names.length; i++) {
    header_parts[i] = escape_cell(sorted_names[i]);
}

const lines = [header_parts.join(',') + '\n'];
const col_count = sorted_names.length;

for (let r = 0; r < input_data.length; r++) {
    const start = row_starts[r];
    const end = row_starts[r + 1];
    const row_cells = new Array(col_count);
    for (let i = start; i < end; i++) {
        row_cells[mapping[flat_indices[i]]] = flat_texts[i];
    }
    for (let c = 0; c < col_count; c++) {
        if (row_cells[c] === undefined) {
            row_cells[c] = '';
        }
    }
    lines.push(row_cells.join(',') + '\n');
}

mkdirSync('/output', { recursive: true });
writeFileSync(file_path, lines.join(''), 'utf8');

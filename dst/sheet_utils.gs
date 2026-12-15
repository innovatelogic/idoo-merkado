function get_table_header_map_sheet(sh, base = 0) {
  if (!sh) { throw new Error(`[get_table_header_map_sheet] Sheet not found!`); }

  const lastCol = sh.getLastColumn();
  const headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];

  const columns = {};
  headers.forEach((name, i) => columns[name] = i + base);
  return columns;
}

//----------------------------------------------------------------------------------------------
function get_table_row_map(sh) {
  
  if (!sh) throw new Error(`[get_table_row_map] error: "${table_name}" not found!`);

  const last_row = sh.getLastRow();
  if (last_row < 2) return {};

  const values = sh.getRange(2, 1, last_row - 1, 1).getValues();

  const rows = {};

  values.forEach((row, i) =>{
    const key = row[0];
    if (!key) return;

    rows[key] = i + 2;
  });
  return rows;
}

//----------------------------------------------------------------------------------------------
function deserialize_data(ss, row_start = 2) {
  if (!ss){
    throw new Error('[deserialise_data] invalid input param');
  }

  const lastRow = ss.getLastRow();
  const lastCol = ss.getLastColumn();

  if (lastRow < row_start) { return []; }

  return ss.getRange(row_start, 1, lastRow - row_start + 1, lastCol)
                  .getValues()
                  .filter(row => row.some(cell => cell !== '' && cell !== null));          
}

//----------------------------------------------------------------------------------------------
function get_spreadsheet_table(spreadsheet_id, table_name){
  var ss = SpreadsheetApp.openById(spreadsheet_id);
  if (!ss) {  throw new Error(`[get_spreadsheet_table] Sheet "${spreadsheet_id}" not found!`); }
  const sh = ss.getSheetByName(table_name);
  if (!sh) {  throw new Error(`[get_spreadsheet_table] Table "${table_name}" not found!`); }
  return sh;

}
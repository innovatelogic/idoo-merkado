function get_payments_desc(payment_ids, spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk") {
  const ss = get_spreadsheet_table(spreadsheet_id, "payment_methods");

  const last_row = ss.getLastRow();
  const last_col = ss.getLastColumn();
  if (last_row < 2) { return {}; }

  const headers = get_table_header_map_sheet(ss);
  const data = ss.getRange(2, 1, last_row - 1, last_col)
                  .getValues()
                  .filter(row => row.some(cell => cell !== '' && cell !== null));

  const ids = new Set(payment_ids.map(String));

  let out = [];

  const _idx_bucket = headers["bucket_id"];
  const _idx_name = headers["name"];

  data.filter(row => ids.has(String(row[0])))
      .forEach(row => out.push({"bucket_id" : Number(row[_idx_bucket]), "name" : row[_idx_name]}));
 
  return out;
}

function TEST_get_payment_methods(){
  {
    const payment_ids = get_payments_desc([1001]);
    console.log(payment_ids);
  }

  {
    const payment_ids = get_payments_desc([1002]);
    console.log(payment_ids);
  }

  {
    const payment_ids = get_payments_desc([1003]);
    console.log(payment_ids);
  }

  {
    const payment_ids = get_payments_desc([1001, 1002]);
    console.log(payment_ids);
  }

  {
    const payment_ids = get_payments_desc([1003, 1002, 1001]);
    console.log(payment_ids);
  }

  {
    const payment_ids = get_payments_desc([0003, 0002, 0001]);
    console.log(payment_ids);
  }

}
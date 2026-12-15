/**
 * @fileoverview Role-Based Access Control (RBAC) and User Session Identity Module.
 *               Sync identityrecords from a Google Sheets centralized registry database.
 * @package      idoo.merkado
 * @author       yurg
 * @copyright    Copyright (c) 2026 idoo.work
 * @license      All Rights Reserved
 * * -----------------------------------------------------------------------------
 * File:         user.js
 * Created:      Monday, July 6, 2026
 * -----------------------------------------------------------------------------
 */

class User {
  constructor(user_id, sheet_id, ctx) { // , role = 0, group = '', accounts = []
        if (!user_id || !sheet_id || !ctx) { throw new Error(`[User::constructor] invalid param`); }
        
        this.user_id = user_id;
        this.sheet_id = sheet_id;
        this.ctx = ctx;
        this.role = String(ctx.role ?? '').toLowerCase();
        this.group = ctx.group ?? '';
        this.accounts = ctx.accounts ?? [];
        this.payment_methods = get_payments_desc(ctx.payment_methods ?? []);
    }

    has_role(role) {
        return (this.role & role) === role;
    }

    spreadsheet(){
      if (this.sheet_id === null || this.sheet_id === '') { 
        return null; 
      }
      const ss = SpreadsheetApp.openById(this.sheet_id);
      if (!ss) { throw new Error(`[User::sheet] spreadsheet "${this.sheet_id}" not found`); }
      return ss;
    }

    sheet(name){
      const ss = this.spreadsheet();
      const sh = ss.getSheetByName(name);
      if (!sh) {
        throw new Error(`[User::sheet] sheet "${name}" in spreadsheet "${this.sheet_id}" not found `);
      }
      return sh;
    }

    is_dealer(){
      return this.group.startsWith("dealer");
    }

    get_org_hierarchy(){
      if (this.group == "owner" || this.group == "manager_L0") { return 0; }
      if (this.is_dealer() || this.group == "manager_L1") { return 1; }
      throw new Error("[User::get_org_hierarchy] invalid org hierarchy");
    }
};

User.Role = {
    SELLER:     1 << 0,   // 0001 1
    MANAGER:    1 << 1,   // 0010 2
    ACCOUNTANT: 1 << 2,   // 0100 4
    OWNER:      1 << 3,   // 1000 8
};

User.Role.ADMIN = User.Role.MANAGER | 
                    User.Role.SELLER |
                    User.Role.ACCOUNTANT |
                    User.Role.OWNER;

//----------------------------------------------------------------------------------------------
function deserialize_users(spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk") {

  var ss = SpreadsheetApp.openById(spreadsheet_id);
  var table_name = "users";
  const sh = ss.getSheetByName(table_name);

  if (!sh) {  throw new Error(`Sheet "${table_name}" not found!`);}
  
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastRow < 2) return [];

  const headers = get_table_header_map_sheet(sh);
  const data = sh.getRange(2, 1, lastRow - 1, lastCol)
                  .getValues()
                  .filter(row => row.some(cell => cell !== '' && cell !== null));

  const users = new Map();

  const _idx_user_id = headers['user_id'];
  const _idx_sheet_id = headers['sheet_id'];
  const _idx_user_ctx = headers['user_ctx'];
  const _idx_user_role = headers['role'];
  const _idx_group = headers['group'];

  data.forEach(row => {
    try {
      users.set(row[_idx_user_id], 
                new User(row[_idx_user_id],
                         row[_idx_sheet_id],
                         row[_idx_user_ctx],
                         row[_idx_user_role],
                         row[_idx_group]));
    } catch (e) {
      Logger.log(`Row failed: ${e.message}`);
    }
  });

  return users;
}

//----------------------------------------------------------------------------------------------
function deserialize_user(curr_user_id, curr_spreadsheet_id, users_spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk")
{
  var sh = SpreadsheetApp.openById(users_spreadsheet_id);
  var table_name = "users";
  const ss = sh.getSheetByName(table_name);

  if (!ss) { throw new Error(`[deserialize_user] Sheet "${table_name}" not found!`); }

  const desc = get_user_raw(ss, curr_user_id);
  if (!desc){
    throw new Error(`[deserialize_user] User not found!`);
  }

  const raw_ctx = desc[curr_spreadsheet_id];
  if (!raw_ctx) { throw new Error(`[deserialize_user] Spreadsheet "${curr_spreadsheet_id}" not found!`); }
  
  return new User(curr_user_id, curr_spreadsheet_id, raw_ctx);
}

//----------------------------------------------------------------------------------------------
function get_current_user(){
  const curr_user_id = Session.getActiveUser().getEmail();
  const curr_spreadsheet_id = SpreadsheetApp.getActiveSpreadsheet().getId();
  const users_spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk";

  return deserialize_user(curr_user_id, curr_spreadsheet_id, users_spreadsheet_id);
}

//----------------------------------------------------------------------------------------------
function get_owner_user() {
  const curr_user_id = "yurii.hunko@idoo.work";
  const curr_spreadsheet_id = SpreadsheetApp.getActiveSpreadsheet().getId();
  const users_spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk";

  return deserialize_user(curr_user_id, curr_spreadsheet_id, users_spreadsheet_id);
}

//----------------------------------------------------------------------------------------------
function get_user_raw(ss, user_id) {
  if (!ss || !user_id) { throw new Error(`[get_user_desc] invalid input param`); }

  const lastRow = ss.getLastRow();
  const lastCol = ss.getLastColumn();
  if (lastRow < 2) { return []; }

  const headers = get_table_header_map_sheet(ss);
  const data = ss.getRange(2, 1, lastRow - 1, lastCol)
                  .getValues()
                  .filter(row => row.some(cell => cell !== '' && cell !== null));

  const row = data.find(r => r[headers['user_id']] === user_id);

  if (!row) { throw new Error(`[get_user_desc] User "${user_id}" not found! `); }

  return JSON.parse(row[headers['user_ctx']]);
}

function get_usr_ctx(ss, user_email_id){
  return get_user_raw(ss, user_email_id);
}

//----------------------------------------------------------------------------------------------
var UserRole = User.Role;
if (typeof module !== "undefined" && module.exports) {
    module.exports = { User,
                       UserRole,
                       get_current_user,
                       request_root_spreadsheet };
}

//----------------------------------------------------------------------------------------------
function get_active_users_ids(app_id, users_spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk") {
  var sh = SpreadsheetApp.openById(users_spreadsheet_id);
  const table_name = 'users';
  const ss = sh.getSheetByName(table_name);

  if (!ss) { throw new Error(`[get_users_for_app] Sheet "${table_name}" not found!`); }

  const lastRow = ss.getLastRow();
  const lastCol = ss.getLastColumn();
  if (lastRow < 2) return [];

  const headers = get_table_header_map_sheet(ss);
  const data = ss.getRange(2, 1, lastRow - 1, lastCol)
                  .getValues()
                  .filter(row => row.some(cell => cell !== '' && cell !== null));

  const users = [];

  const _idx_user_id = headers['user_id'];
  const _idx_user_ctx = headers['user_ctx'];

  data.forEach(row => {
    const user_id = row[_idx_user_id];
    const raw_ctx = row[_idx_user_ctx];

    if (!raw_ctx || user_id === '' || user_id === null || user_id === undefined) { return; }

    try {
      const js = JSON.parse(raw_ctx);
      if (js && app_id in js && !users.includes(user_id)){
        users.push(user_id);
      }
    } catch (e) {
      Logger.log(`[get_active_users_ids] Row failed: ${e.message}`);
    }
  });
  return users;
}

//----------------------------------------------------------------------------------------------
function TEST_get_active_user_ids(){
  const curr_spreadsheet_id = "1ygEPOsFbzveVtx90pWYMkiOlZJdbOc7HJiLaGN3vKZM";
  const users = get_active_users_ids(curr_spreadsheet_id);
  console.log(users);
}

//----------------------------------------------------------------------------------------------
function TEST_deserialize_user()
{
  const curr_user_id = "dev.user@idoo.work";
  const curr_spreadsheet_id = "1ygEPOsFbzveVtx90pWYMkiOlZJdbOc7HJiLaGN3vKZM";
  const users_spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk";

  const user = deserialize_user(curr_user_id, curr_spreadsheet_id, users_spreadsheet_id);

  console.log(user);
}

//----------------------------------------------------------------------------------------------
function TEST_deserialize_xbat_user()
{
  const curr_user_id = "dev.user@idoo.work";
  const curr_spreadsheet_id = "1KAO7956nA8VYf-X8KkV2duCAYm8AlQ0lNjrNf5GvUHU";
  const users_spreadsheet_id = "1QjpZXzhDAZqxbDVc3yAxWnH0Qa-DTrf2B7wg9fDyfDk";

  const user = deserialize_user(curr_user_id, curr_spreadsheet_id, users_spreadsheet_id);

  console.log(user);
}

//----------------------------------------------------------------------------------------------
function TEST_User_rights()
{
  const usr_SELLER = new User("1", "", null, User.Role.SELLER);
  const usr_MANAGER = new User("1", "", null, User.Role.MANAGER);
  const usr_ACCOUNTANT = new User("1", "", null, User.Role.ACCOUNTANT);
  const usr_OWNER = new User("1", "", null, User.Role.OWNER);
  const usr_ADMIN = new User("1", "", null, User.Role.ADMIN);

  // SELLER
  if (!usr_SELLER.has_role(User.Role.SELLER)) throw new Error("Test failed");
  if (usr_SELLER.has_role(User.Role.MANAGER | User.Role.ACCOUNTANT | User.Role.OWNER)) throw new Error("Test failed");
  if (usr_SELLER.has_role(User.Role.ADMIN)) throw new Error("Test failed");

  // MANAGER
  if (!usr_MANAGER.has_role(User.Role.MANAGER)) throw new Error("Test failed");
  if (usr_MANAGER.has_role(User.Role.SELLER)) throw new Error("Test failed");
  if (usr_MANAGER.has_role(User.Role.OWNER | User.Role.ACCOUNTANT)) throw new Error("Test failed");

  // OWNER
  if (!usr_OWNER.has_role(User.Role.OWNER)) throw new Error("Test failed");
  if (usr_OWNER.has_role(User.Role.SELLER)) throw new Error("Test failed");

  // ADMIN
  if (!usr_ADMIN.has_role(User.Role.SELLER)) throw new Error("Test failed");
  if (!usr_ADMIN.has_role(User.Role.MANAGER)) throw new Error("Test failed");
  if (!usr_ADMIN.has_role(User.Role.ACCOUNTANT)) throw new Error("Test failed");
  if (!usr_ADMIN.has_role(User.Role.OWNER)) throw new Error("Test failed");

  if (!usr_ADMIN.has_role(User.Role.SELLER | User.Role.MANAGER)) throw new Error("Test failed");
  if (!usr_ADMIN.has_role(User.Role.MANAGER | User.Role.ACCOUNTANT)) throw new Error("Test failed");
  if (!usr_ADMIN.has_role(User.Role.SELLER | User.Role.MANAGER | User.Role.ACCOUNTANT)) throw new Error("Test failed");
}

//----------------------------------------------------------------------------------------------
function TEST_Request_Form()
{
  const usr = new User("1", "", JSON.stringify([
      {
        "name": "🟢 DEV: Bike",
        "id": "1un_JsVWL7UC5J-2UvoxkOFhcDj__CdCUoTzTW2zxqrk"
      },
      {
        "name": "🟢 DEV: Xbat",
        "id": "1TD1uQTRf3gCqHRXxAt5Q2jTzsTjZ-o0hlRY-vjT41pE"
      }
    ]), User.Role.SELLER);

    //usr.request_root_spreadsheet();
}

//----------------------------------------------------------------------------------------------
function TEST_CreateUserContextNullParam()
{
  let exceptionCaught = false;

  try {
    new User("curr_user_id", "curr_spreadsheet_id", null);
  } catch (e) {
    exceptionCaught = true;
    console.log("Expected exception caught:", e.message);

    if (!e.message.includes("[User::constructor] invalid param")) {  throw new Error("Unexpected exception: " + e.message);}
  }

  if (!exceptionCaught) { throw new Error("Expected constructor to throw an exception"); }
}

//----------------------------------------------------------------------------------------------
function TEST_CreateUserContextEmpty() {
  const user = new User("curr_user_id", "curr_spreadsheet_id", {});

  if (user.role !== 0) { throw new Error(`Expected role=0, got ${user.role}`); }
  if (user.group !== '') { throw new Error(`Expected group='', got '${user.group}'`); }

  if (!Array.isArray(user.accounts) || user.accounts.length !== 0) {
    throw new Error(`Expected accounts=[], got ${JSON.stringify(user.accounts)}` );
  }
}



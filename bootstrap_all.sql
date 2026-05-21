-- Bootstrap full database setup in one run.
-- Run from MySQL client after selecting/creating the target database.

SOURCE D:/QuanlyNhansu/website_quan_ly_nhan_su_microservice_spingboot_reactjs/qlns_new_full_seed_30.sql;
SOURCE D:/QuanlyNhansu/website_quan_ly_nhan_su_microservice_spingboot_reactjs/backend/payroll_data_cleanup.sql;
SOURCE D:/QuanlyNhansu/website_quan_ly_nhan_su_microservice_spingboot_reactjs/backend/worktime_constraints_migration.sql;
SOURCE D:/QuanlyNhansu/website_quan_ly_nhan_su_microservice_spingboot_reactjs/backend/payroll_items_migration.sql;

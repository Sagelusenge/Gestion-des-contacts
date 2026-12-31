ALTER TABLE users
  ADD COLUMN profile_image MEDIUMTEXT NULL
  AFTER must_change_password;

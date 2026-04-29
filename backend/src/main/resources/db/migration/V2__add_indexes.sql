CREATE INDEX idx_rooms_created_by ON rooms(created_by_user_id);
CREATE INDEX idx_room_members_room_id ON room_members(room_id);
CREATE INDEX idx_room_members_user_id ON room_members(user_id);
CREATE INDEX idx_code_history_room_id ON code_history(room_id);
CREATE INDEX idx_code_history_user_id ON code_history(user_id);

import {sqliteTable,text} from 'drizzle-orm/sqlite-core';
export const members=sqliteTable('forme_members',{
 userId:text('user_id').primaryKey(),
 nickname:text('nickname').notNull(),
 createdAt:text('created_at').notNull(),
});

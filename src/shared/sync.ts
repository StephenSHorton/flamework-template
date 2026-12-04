/** charm-sync key for one player's data. Unique per player, as charm-sync requires. */
export function dataSyncKey(userId: number): string {
	return `data-${userId}`;
}

/**
 * Core renders one row per track for every playlist, open or not, and repeats that on every play, stop or edit.
 * This leaves the rows of closed playlists out and builds them when the playlist is opened or matches a search.
 */
/** Rows shown per closed playlist while searching. Opening the playlist shows the rest. */
const SEARCH_ROWS = 100;

// "setup" runs after every module's "init" and before the sidebar is constructed, so this wraps whatever class is in use.
Hooks.once("setup", () => {
  const Base = CONFIG.ui.playlists;

  CONFIG.ui.playlists = class LazyPlaylistDirectory extends Base {
    /** Playlist contexts from the latest render, with all their rows, by playlist id. */
    #contexts = new Map();

    /** The search in effect, or null. */
    #search = null;

    /** @inheritDoc */
    async _prepareContext(options) {
      await foundry.applications.handlebars.getTemplate(this.constructor._entryPartial); // so rows can be built synchronously later
      return super._prepareContext(options);
    }

    /** @inheritDoc */
    _preparePlaylistContext(root, playlist) {
      const context = super._preparePlaylistContext(root, playlist);
      this.#contexts.set(playlist.id, context);
      return context.expanded ? context : { ...context, sounds: [] };
    }

    /** @inheritDoc */
    async _onClickEntry(event, target) {
      const result = await super._onClickEntry(event, target);
      const entry = target.closest("[data-entry-id]");
      if ( this._expanded.has(entry?.dataset.entryId) ) {
        this.#fill(entry);
        if ( this.#search ) super._onMatchSearchEntry(this.#search.query, this.#search.entryIds, entry, this.#search.options);
      }
      return result;
    }

    /** @inheritDoc */
    _onSearchFilter(event, query, rgx, html) {
      if ( !query ) this.#search = null;
      return super._onSearchFilter(event, query, rgx, html);
    }

    /** @inheritDoc */
    _onMatchSearchEntry(query, entryIds, element, options = {}) {
      const id = element.dataset.entryId;
      if ( query ) this.#search = { query, entryIds, options };
      if ( this._expanded.has(id) ) this.#fill(element);
      else if ( query && entryIds.has(id) ) {
        const all = options.plNameHits?.has(id);
        this.#fill(element, (row) => all || options.soundIds?.has(row.id));
      }
      else this.#clear(element);
      return super._onMatchSearchEntry(query, entryIds, element, options);
    }

    /**
     * Build a playlist's track rows.
     * @param {HTMLElement} entry                     The playlist's list item.
     * @param {(row: object) => boolean} [predicate]  Limit to matching rows, up to SEARCH_ROWS. Omit to build them all.
     */
    #fill(entry, predicate) {
      const list = entry.querySelector(".playlist-sounds");
      const context = this.#contexts.get(entry.dataset.entryId);
      if ( !list || !context ) return;
      const rows = context.sounds;
      if ( !predicate && (list.querySelectorAll(":scope > .sound").length === rows.length) ) return;
      const wanted = predicate ? rows.filter(predicate) : rows;
      const shown = predicate ? wanted.slice(0, SEARCH_ROWS) : wanted;
      // Render through the playlist template in use, so rows look right when another module has replaced it.
      const holder = document.createElement("template");
      holder.innerHTML = Handlebars.partials[this.constructor._entryPartial]({ ...context, sounds: shown },
        { allowProtoMethodsByDefault: true, allowProtoPropertiesByDefault: true });
      list.replaceChildren(...(holder.content.querySelector(".playlist-sounds")?.children ?? []));
      if ( shown.length < wanted.length ) {
        const more = document.createElement("li");
        more.className = "lazy-playlists-more";
        more.textContent = `+${(wanted.length - shown.length).toLocaleString(game.i18n.lang)}`;
        list.append(more);
      }
      // Same drag source as core. The drop target on the directory itself is already bound.
      new foundry.applications.ux.DragDrop.implementation({
        dragSelector: ".sound",
        dropSelector: ".lazy-playlists-no-drop",
        permissions: { dragstart: this._canDragStart.bind(this) },
        callbacks: { dragstart: this._onDragStart.bind(this) }
      }).bind(list);
    }

    /** Drop the rows of a closed playlist. */
    #clear(entry) {
      entry.querySelector(".playlist-sounds")?.replaceChildren();
    }
  };
});

/*
 * PokeHelper — lecture du combat Showdown (ancien client, window.app).
 * Ne fait que LIRE l'état affiché : aucune action dans le combat.
 * Expose globalThis.PokeHelperReader.readSnapshot(app) → instantané v1 | null.
 */
(function (root) {
  'use strict';
  var lastRoomId = null;

  function hpPercent(p) {
    if (!p || !p.maxhp) return 100;
    return Math.round((p.hp / p.maxhp) * 1000) / 10;
  }

  function copyBoosts(b) {
    var out = {};
    if (b) for (var k in b) if (typeof b[k] === 'number' && b[k] !== 0) out[k] = b[k];
    return out;
  }

  function cleanItem(item) {
    // Showdown note parfois "(exists)" quand l'objet n'est pas encore identifié.
    return item && item.charAt(0) !== '(' ? item : '';
  }

  function baseMon(p) {
    return {
      species: p.speciesForme || '',
      level: p.level || 100,
      hpPercent: hpPercent(p),
      status: p.status || '',
      boosts: copyBoosts(p.boosts),
      terastallized: p.terastallized || '',
      item: cleanItem(p.item),
      ability: p.ability || '',
    };
  }

  function revealedMoves(p) {
    var out = [];
    var track = (p && p.moveTrack) || [];
    for (var i = 0; i < track.length; i++) {
      var name = track[i] && track[i][0];
      if (name && name.charAt(0) !== '*') out.push(name);
    }
    return out;
  }

  function findRoom(app) {
    if (!app) return null;
    if (app.curRoom && app.curRoom.battle) return app.curRoom;
    if (lastRoomId && app.rooms && app.rooms[lastRoomId] && app.rooms[lastRoomId].battle) return app.rooms[lastRoomId];
    return null;
  }

  function readSnapshot(app) {
    var room = findRoom(app);
    if (!room) return null;
    lastRoomId = room.id;
    var b = room.battle;
    var myActive = b.mySide && b.mySide.active && b.mySide.active[0];
    var farActive = b.farSide && b.farSide.active && b.farSide.active[0];

    var me = null;
    if (myActive && myActive.speciesForme) {
      me = baseMon(myActive);
      me.teraType = '';
      me.moves = [];
      var team = b.myPokemon || (room.request && room.request.side && room.request.side.pokemon) || null;
      if (team) {
        var server = null;
        for (var i = 0; i < team.length; i++) if (team[i].ident === myActive.ident) server = team[i];
        if (!server) for (var j = 0; j < team.length; j++) if (team[j].active) server = team[j];
        if (server) {
          me.teraType = server.teraType || '';
          me.item = server.item || me.item;
          me.ability = server.ability || server.baseAbility || me.ability;
          me.moves = (server.moves || []).slice(0, 4);
        }
      } else {
        me.moves = revealedMoves(myActive);
      }
    }

    var them = null;
    if (farActive && farActive.speciesForme) {
      them = baseMon(farActive);
      them.revealedMoves = revealedMoves(farActive);
    }

    var conditions = [];
    [b.mySide, b.farSide].forEach(function (s) {
      if (s && s.sideConditions) for (var k in s.sideConditions) conditions.push(k);
    });
    var terrain = '';
    (b.pseudoWeather || []).forEach(function (pw) {
      var name = pw && pw[0];
      if (name && /terrain/i.test(name)) terrain = name;
    });

    return {
      v: 1,
      roomId: room.id || '',
      turn: typeof b.turn === 'number' ? b.turn : 0,
      format: b.tier || '',
      me: me,
      them: them,
      field: {
        weather: b.weather || '',
        terrain: terrain,
        screens: conditions.some(function (c) { return c === 'reflect' || c === 'lightscreen' || c === 'auroraveil'; }),
      },
    };
  }

  root.PokeHelperReader = { readSnapshot: readSnapshot, reset: function () { lastRoomId = null; } };
})(globalThis);

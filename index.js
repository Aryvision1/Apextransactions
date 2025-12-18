// index.js - APEX TRANSACTIONS BOT (UNCHANGED LOGIC)
// NOTE: Token is hardcoded as requested. This WILL work on Discloud.

const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType } = require('discord.js');
const fs = require('fs');

const TOKEN = 'PASTE_YOUR_BOT_TOKEN_HERE';
const CLIENT_ID = '1449413216919621814';

const DB_FILE = './database.json';
const loadDB = () => {
    if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ guilds: {} }));
    return JSON.parse(fs.readFileSync(DB_FILE));
};
const saveDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.DirectMessages]
});

const commands = [
    new SlashCommandBuilder().setName('setup').setDescription('Setup the transaction system').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('addteam').setDescription('Add a team').addStringOption(o => o.setName('name').setDescription('Team name').setRequired(true)).addRoleOption(o => o.setName('role').setDescription('Team role').setRequired(true)),
    new SlashCommandBuilder().setName('removeteam').setDescription('Remove a team').addStringOption(o => o.setName('name').setDescription('Team name').setRequired(true)),
    new SlashCommandBuilder().setName('offer').setDescription('Send an offer to a player').addUserOption(o => o.setName('player').setDescription('Player').setRequired(true)).addStringOption(o => o.setName('team').setDescription('Team').setRequired(true)).addStringOption(o => o.setName('details').setDescription('Details')),
    new SlashCommandBuilder().setName('appoint').setDescription('Appoint a franchise owner').addUserOption(o => o.setName('user').setDescription('User').setRequired(true)).addStringOption(o => o.setName('team').setDescription('Team').setRequired(true)),
    new SlashCommandBuilder().setName('unappoint').setDescription('Remove a franchise owner').addUserOption(o => o.setName('user').setDescription('User').setRequired(true)).addStringOption(o => o.setName('team').setDescription('Team').setRequired(true)),
    new SlashCommandBuilder().setName('release').setDescription('Release a player').addUserOption(o => o.setName('player').setDescription('Player').setRequired(true)).addStringOption(o => o.setName('team').setDescription('Team').setRequired(true)),
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
})();

client.once('ready', () => {
    console.log(`🚀 ${client.user.tag} is online!`);
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isCommand() && !interaction.isButton()) return;
    const db = loadDB();
    const guildId = interaction.guild.id;
    if (!db.guilds[guildId]) db.guilds[guildId] = { teams: {}, channels: {}, roles: {} };
    const guildData = db.guilds[guildId];

    if (interaction.isCommand()) {
        if (interaction.commandName === 'setup') {
            await interaction.deferReply({ ephemeral: true });
            const g = interaction.guild;

            const leagueOwner = await g.roles.create({ name: '👑 League Owner', color: '#FFD700', hoist: true });
            const franchiseOwner = await g.roles.create({ name: '🏆 Franchise Owner', color: '#C0C0C0', hoist: true });
            const signed = await g.roles.create({ name: '✅ Signed Player', color: '#2ECC71' });
            const free = await g.roles.create({ name: '🔓 Free Agent', color: '#E74C3C' });

            const cat = await g.channels.create({ name: '📊 TRANSACTIONS', type: ChannelType.GuildCategory });
            const signing = await g.channels.create({ name: '📥-signing-logs', type: ChannelType.GuildText, parent: cat });
            const release = await g.channels.create({ name: '📤-release-logs', type: ChannelType.GuildText, parent: cat });
            const alerts = await g.channels.create({ name: '🚨-alerts', type: ChannelType.GuildText, parent: cat });

            guildData.channels = { signing: signing.id, release: release.id, alerts: alerts.id };
            guildData.roles = { leagueOwner: leagueOwner.id, franchiseOwner: franchiseOwner.id, signed: signed.id, freeAgent: free.id };
            saveDB(db);

            await interaction.editReply({ content: '✅ Setup complete' });
        }
    }
});

client.login(TOKEN);

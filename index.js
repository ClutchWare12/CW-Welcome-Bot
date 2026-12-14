require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const required = ["BOT_TOKEN", "CLIENT_ID", "GUILD_ID", "WELCOME_CHANNEL_ID"];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  console.error("Missing environment variables:", missing.join(", "));
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const commands = [
  new SlashCommandBuilder()
    .setName("test-welcome")
    .setDescription("Send a preview of the ClutchWare welcome message.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map((command) => command.toJSON());

function makeWelcomeEmbed(member, isPreview = false) {
  const guild = member.guild;
  const embed = new EmbedBuilder()
    .setColor(0xe32636)
    .setAuthor({ name: "CLUTCHWARE • COMMUNITY" })
    .setTitle("🔴 Welcome to ClutchWare!")
    .setDescription(
      isPreview
        ? "A new member has joined the community! We're glad to have you here."
        : `Welcome ${member} to **${guild.name}**! We're glad you're here.`
    )
    .addFields(
      { name: "👤 Member", value: isPreview ? member.user.tag : member.user.tag, inline: true },
      { name: "📊 Member Count", value: String(guild.memberCount), inline: true },
      { name: "🚀 Get Started", value: "Read the server rules and check out the channels to get started!", inline: false }
    )
    .setThumbnail(member.displayAvatarURL({ size: 256 }))
    .setFooter({ text: "CLUTCHWARE • Welcome to the community" })
    .setTimestamp();

  return embed;
}

client.once("ready", () => {
  console.log(`🔴 CLUTCHWARE WELCOME BOT ONLINE! Logged in as ${client.user.tag}`);
});

client.on("guildMemberAdd", async (member) => {
  try {
    const channel = await client.channels.fetch(process.env.WELCOME_CHANNEL_ID);
    if (!channel || !channel.isTextBased()) {
      throw new Error("WELCOME_CHANNEL_ID does not point to a text channel.");
    }

    await channel.send({
      content: `Welcome to ClutchWare, ${member}!`,
      embeds: [makeWelcomeEmbed(member)]
    });
    console.log(`Welcomed ${member.user.tag} in ${member.guild.name}`);
  } catch (error) {
    console.error("Could not send welcome message:", error);
  }
});

client.on("guildMemberRemove", async (member) => {
  const channelId = process.env.GOODBYE_CHANNEL_ID;
  if (!channelId) return;

  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel || !channel.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(0x292929)
      .setAuthor({ name: "CLUTCHWARE • COMMUNITY" })
      .setTitle("👋 Member left")
      .setDescription(`**${member.user.tag}** has left the server. We'll see you again!`)
      .setThumbnail(member.displayAvatarURL({ size: 256 }))
      .setFooter({ text: "CLUTCHWARE • Community" })
      .setTimestamp();

    await channel.send({ embeds: [embed] });
    console.log(`Goodbye message sent for ${member.user.tag}`);
  } catch (error) {
    console.error("Could not send goodbye message:", error);
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== "test-welcome") return;

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      content: "Only server administrators can use this command.",
      ephemeral: true
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const channel = await client.channels.fetch(process.env.WELCOME_CHANNEL_ID);
    if (!channel || !channel.isTextBased()) {
      throw new Error("WELCOME_CHANNEL_ID does not point to a text channel.");
    }

    await channel.send({
      content: `Welcome to ClutchWare, <@${interaction.user.id}>! (Preview)`,
      embeds: [makeWelcomeEmbed(interaction.member, true)]
    });

    await interaction.editReply(`✅ Welcome preview sent to <#${process.env.WELCOME_CHANNEL_ID}>.`);
  } catch (error) {
    console.error("Welcome preview failed:", error);
    await interaction.editReply("I couldn't send the preview. Check the channel ID and the bot's channel permissions.");
  }
});

async function start() {
  const rest = new REST({ version: "10" }).setToken(process.env.BOT_TOKEN);

  await client.login(process.env.BOT_TOKEN);
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );

  console.log("CW Welcome Bot commands registered.");
}

start().catch((error) => {
  console.error("CW Welcome Bot failed to start:", error);
  process.exit(1);
});

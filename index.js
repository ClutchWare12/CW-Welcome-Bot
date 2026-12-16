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
const missing = required.filter(key => !process.env[key]);

if (missing.length) {
  console.error("Missing environment variables:", missing.join(", "));
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

const adminOnly = command => command.setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

const commands = [
  adminOnly(new SlashCommandBuilder().setName("test-welcome").setDescription("Preview the ClutchWare welcome message.")),
  adminOnly(new SlashCommandBuilder().setName("test-goodbye").setDescription("Preview the ClutchWare goodbye message.")),
  adminOnly(new SlashCommandBuilder().setName("welcome-test").setDescription("Send a test welcome message.")),
  adminOnly(new SlashCommandBuilder().setName("goodbye-test").setDescription("Send a test goodbye message.")),
  new SlashCommandBuilder().setName("member-count").setDescription("See how many members are in ClutchWare."),
  new SlashCommandBuilder().setName("server-info").setDescription("View information about the ClutchWare server."),
  new SlashCommandBuilder().setName("member-info").setDescription("View a member's server profile.").addUserOption(o => o.setName("user").setDescription("Member to inspect")),
  new SlashCommandBuilder().setName("avatar").setDescription("View a member's profile picture.").addUserOption(o => o.setName("user").setDescription("Member whose avatar you want")),
  new SlashCommandBuilder().setName("boost-stats").setDescription("View ClutchWare server boosting statistics."),
  new SlashCommandBuilder().setName("bot-info").setDescription("View ClutchWare Welcome Bot information."),
  new SlashCommandBuilder().setName("ping").setDescription("Check whether the bot is responding."),
  new SlashCommandBuilder().setName("server-stats").setDescription("View detailed ClutchWare server statistics."),
  new SlashCommandBuilder().setName("role-info").setDescription("View details about a server role.").addRoleOption(o => o.setName("role").setDescription("Role to inspect").setRequired(true)),
  adminOnly(new SlashCommandBuilder().setName("welcome-config").setDescription("Check the current welcome and goodbye channel configuration.")),
  adminOnly(new SlashCommandBuilder().setName("goodbye-config").setDescription("Check the goodbye channel configuration.")),
  adminOnly(new SlashCommandBuilder().setName("welcome-preview").setDescription("Send a preview of the welcome message.")),
  adminOnly(new SlashCommandBuilder().setName("goodbye-preview").setDescription("Send a preview of the goodbye message.")),
  new SlashCommandBuilder().setName("welcome-image").setDescription("Show the configured welcome banner image."),
  new SlashCommandBuilder().setName("invite-info").setDescription("View the server's invite information."),
  new SlashCommandBuilder().setName("channel-info").setDescription("View information about a server channel.").addChannelOption(o=>o.setName("channel").setDescription("Channel to inspect").setRequired(true)),
  new SlashCommandBuilder().setName("server-icon").setDescription("Show the ClutchWare server icon.")
].map(command => command.toJSON());

function makeWelcomeEmbed(member, isPreview = false) {
  const guild = member.guild;
  const created = Math.floor(member.user.createdTimestamp / 1000);

  const embed = new EmbedBuilder()
    .setColor(0x8B5CF6)
    .setAuthor({ name: "CLUTCHWARE • OFFICIAL COMMUNITY" })
    .setTitle("🔥 WELCOME TO CLUTCHWARE 🔥")
    .setDescription(
      isPreview
        ? "A new member has joined the community! We're glad to have you here."
        : "👑 Welcome " + member + " to **" + guild.name + "**!\n\nYou're officially part of the ClutchWare community. Get settled in, explore the server and stay tuned for what's coming next. 💜"
    )
    .addFields(
      { name: "👤 NEW MEMBER", value: member.user.tag, inline: true },
      { name: "📊 COMMUNITY SIZE", value: guild.memberCount.toLocaleString(), inline: true },
      { name: "🗓️ ACCOUNT CREATED", value: "<t:" + created + ":D>", inline: true },
      { name: "🚀 YOUR NEXT STEPS", value: "📜 Read the server rules\n💬 Introduce yourself\n📢 Check the latest announcements\n🎁 Keep an eye out for releases and giveaways" },
      { name: "💜 THE CLUTCHWARE COMMUNITY", value: "Exclusive updates • Product news • Giveaways • Community support" }
    )
    .setThumbnail(member.displayAvatarURL({ size: 256 }))
    .setFooter({ text: "CLUTCHWARE • STAY AHEAD. STAY CLUTCH." })
    .setTimestamp();

  // Optional custom artwork URL. Set WELCOME_BANNER_URL in the host environment.
  if (process.env.WELCOME_BANNER_URL) {
    embed.setImage(process.env.WELCOME_BANNER_URL);
  }

  return embed;
}

function makeGoodbyeEmbed(member, isPreview = false) {
  return new EmbedBuilder()
    .setColor(0x100B19)
    .setTitle("👋 A member has left")
    .setDescription(
      isPreview
        ? "This is a preview of the ClutchWare goodbye message."
        : "**" + member.user.tag + "** has left ClutchWare. We hope to see you again!"
    )
    .setThumbnail(member.displayAvatarURL({ size: 256 }))
    .setFooter({ text: "CLUTCHWARE • Community" })
    .setTimestamp();
}

function makeServerInfoEmbed(guild) {
  const created = Math.floor(guild.createdTimestamp / 1000);
  const embed = new EmbedBuilder()
    .setColor(0x8B5CF6)
    .setTitle("🔥 " + guild.name)
    .setDescription("**CLUTCHWARE • SERVER INFORMATION**")
    .addFields(
      { name: "👥 MEMBERS", value: guild.memberCount.toLocaleString(), inline: true },
      { name: "🆔 SERVER ID", value: guild.id, inline: true },
      { name: "📅 CREATED", value: "<t:" + created + ":D>", inline: true }
    )
    .setFooter({ text: "CLUTCHWARE • STAY AHEAD. STAY CLUTCH." })
    .setTimestamp();

  const icon = guild.iconURL({ size: 256 });
  if (icon) embed.setThumbnail(icon);
  return embed;
}

async function getTextChannel(channelId) {
  if (!channelId) return null;
  const channel = await client.channels.fetch(channelId);
  if (!channel || !channel.isTextBased() || !channel.send) return null;
  return channel;
}

client.once("ready", () => {
  console.log("🔥 CLUTCHWARE WELCOME BOT ONLINE! Logged in as " + client.user.tag);
  console.log("Serving " + client.guilds.cache.size + " server(s).");
});

client.on("guildMemberAdd", async member => {
  try {
    const channel = await getTextChannel(process.env.WELCOME_CHANNEL_ID);
    if (!channel) throw new Error("Welcome channel is invalid or inaccessible.");

    await channel.send({
      content: "🔥 Welcome to ClutchWare, " + member + "!",
      embeds: [makeWelcomeEmbed(member)],
      allowedMentions: { users: [member.id] }
    });

    console.log("Welcomed " + member.user.tag);
  } catch (error) {
    console.error("Could not send welcome message:", error);
  }
});

client.on("guildMemberRemove", async member => {
  const channelId = process.env.GOODBYE_CHANNEL_ID;
  if (!channelId) return;

  try {
    const channel = await getTextChannel(channelId);
    if (!channel) throw new Error("Goodbye channel is invalid or inaccessible.");
    await channel.send({ embeds: [makeGoodbyeEmbed(member)] });
    console.log("Goodbye message sent for " + member.user.tag);
  } catch (error) {
    console.error("Could not send goodbye message:", error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  let command = interaction.commandName;

  if (command === "channel-info") {
    const channel=interaction.options.getChannel("channel",true);
    const fields=[
      {name:"Channel",value:channel.toString(),inline:true},
      {name:"Channel ID",value:channel.id,inline:true},
      {name:"Type",value:String(channel.type),inline:true},
      {name:"Created",value:"<t:"+Math.floor(channel.createdTimestamp/1000)+":R>",inline:true}
    ];
    if ("topic" in channel && channel.topic) fields.push({name:"Topic",value:channel.topic.slice(0,1024)});
    if ("parent" in channel && channel.parent) fields.push({name:"Category",value:channel.parent.name,inline:true});
    return interaction.reply({embeds:[new EmbedBuilder().setColor(0x8B5CF6).setTitle("📁 CHANNEL INFORMATION").addFields(fields)],ephemeral:true});
  }
  if (command === "server-icon") {
    const icon=interaction.guild.iconURL({size:1024,extension:"png"});
    if (!icon) return interaction.reply({content:"This server does not have an icon set.",ephemeral:true});
    return interaction.reply({embeds:[new EmbedBuilder().setColor(0x8B5CF6).setTitle("💜 CLUTCHWARE SERVER ICON").setImage(icon)]});
  }

  if (command === "ping") {
    const latency = Math.round(client.ws.ping);
    await interaction.reply({
      content: "🏓 **ClutchWare is online!** WebSocket latency: **" + latency + "ms**",
      ephemeral: true
    });
    return;
  }

  if (command === "member-count") {
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x8B5CF6)
          .setTitle("👥 ClutchWare Member Count")
          .setDescription("Our community currently has **" + interaction.guild.memberCount.toLocaleString() + " members**!")
          .setFooter({ text: "CLUTCHWARE • Community" })
          .setTimestamp()
      ]
    });
    return;
  }

  if (command === "server-info") {
    await interaction.reply({ embeds: [makeServerInfoEmbed(interaction.guild)] });
    return;
  }
  if (command === "server-stats") {
    const guild = interaction.guild;
    const members = await guild.members.fetch().catch(() => null);
    const humans = members ? members.filter(m => !m.user.bot).size : "Unavailable";
    const bots = members ? members.filter(m => m.user.bot).size : "Unavailable";
    const channels = await guild.channels.fetch();
    const textChannels = channels.filter(c => c && c.isTextBased()).size;
    const voiceChannels = channels.filter(c => c && c.isVoiceBased()).size;
    const embed = new EmbedBuilder().setColor(0x8B5CF6).setTitle("📊 CLUTCHWARE SERVER STATISTICS")
      .addFields(
        { name: "Total members", value: String(guild.memberCount), inline: true },
        { name: "Humans", value: String(humans), inline: true },
        { name: "Bots", value: String(bots), inline: true },
        { name: "Text channels", value: String(textChannels), inline: true },
        { name: "Voice channels", value: String(voiceChannels), inline: true },
        { name: "Roles", value: String(guild.roles.cache.size), inline: true },
        { name: "Boosts", value: String(guild.premiumSubscriptionCount || 0), inline: true },
        { name: "Boost level", value: "Level " + guild.premiumTier, inline: true }
      ).setFooter({ text: "CLUTCHWARE • Server analytics" }).setTimestamp();
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (command === "role-info") {
    const role = interaction.options.getRole("role", true);
    const embed = new EmbedBuilder().setColor(role.color || 0x8B5CF6).setTitle("💜 ROLE INFORMATION")
      .addFields(
        { name: "Role", value: role.toString(), inline: true },
        { name: "Role ID", value: role.id, inline: true },
        { name: "Members", value: String(role.members.size), inline: true },
        { name: "Position", value: String(role.position), inline: true },
        { name: "Mentionable", value: role.mentionable ? "Yes" : "No", inline: true },
        { name: "Hoisted", value: role.hoist ? "Yes" : "No", inline: true },
        { name: "Created", value: "<t:" + Math.floor(role.createdTimestamp / 1000) + ":R>", inline: true }
      ).setTimestamp();
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (["welcome-config", "goodbye-config"].includes(command)) {
    const welcome = process.env.WELCOME_CHANNEL_ID;
    const goodbye = process.env.GOODBYE_CHANNEL_ID;
    const embed = new EmbedBuilder().setColor(0x8B5CF6).setTitle("⚙️ CLUTCHWARE WELCOME CONFIGURATION")
      .addFields(
        { name: "Welcome channel", value: welcome ? "<#" + welcome + ">" : "Not configured", inline: true },
        { name: "Goodbye channel", value: goodbye ? "<#" + goodbye + ">" : "Not configured", inline: true },
        { name: "Welcome banner", value: process.env.WELCOME_BANNER_URL ? "Configured" : "Not configured", inline: true },
        { name: "Automatic member role", value: "Disabled — verification flow manages member roles.", inline: false }
      ).setFooter({ text: "CLUTCHWARE • Configuration check" }).setTimestamp();
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }


  if (command === "member-info") {
    const user = interaction.options.getUser("user") || interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) return interaction.reply({ content: "That member could not be found in this server.", ephemeral: true });
    const roles = member.roles.cache.filter(role => role.id !== interaction.guild.id).map(role => role.toString()).slice(0, 15);
    const created = Math.floor(user.createdTimestamp / 1000);
    const joined = member.joinedTimestamp ? Math.floor(member.joinedTimestamp / 1000) : null;
    const embed = new EmbedBuilder().setColor(0x8B5CF6).setTitle("💜 Member profile").setThumbnail(user.displayAvatarURL({ size: 512 }))
      .addFields(
        { name: "User", value: user.tag, inline: true },
        { name: "User ID", value: user.id, inline: true },
        { name: "Account created", value: "<t:" + created + ":R>", inline: true },
        { name: "Joined server", value: joined ? "<t:" + joined + ":R>" : "Unknown", inline: true },
        { name: "Roles", value: roles.join(", ") || "No assigned roles" }
      ).setTimestamp();
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (command === "avatar") {
    const user = interaction.options.getUser("user") || interaction.user;
    const url = user.displayAvatarURL({ size: 1024 });
    const embed = new EmbedBuilder().setColor(0x8B5CF6).setTitle("💜 " + user.tag + "'s avatar").setImage(url).setURL(url);
    return interaction.reply({ embeds: [embed] });
  }

  if (command === "boost-stats") {
    const boosters = interaction.guild.members.cache.filter(member => member.premiumSince).size;
    const embed = new EmbedBuilder().setColor(0x8B5CF6).setTitle("🚀 ClutchWare Boost Statistics")
      .addFields(
        { name: "Server boosts", value: String(interaction.guild.premiumSubscriptionCount || 0), inline: true },
        { name: "Boost level", value: "Level " + interaction.guild.premiumTier, inline: true },
        { name: "Boosting members cached", value: String(boosters), inline: true }
      ).setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  if (command === "bot-info") {
    const uptime = Math.floor(client.uptime / 1000);
    const embed = new EmbedBuilder().setColor(0x8B5CF6).setTitle("💜 CW Welcome Bot")
      .setDescription("ClutchWare community welcome and server information.")
      .addFields(
        { name: "Status", value: "Online", inline: true },
        { name: "Latency", value: Math.round(client.ws.ping) + "ms", inline: true },
        { name: "Uptime", value: Math.floor(uptime / 3600) + "h " + Math.floor((uptime % 3600) / 60) + "m", inline: true },
        { name: "Servers", value: String(client.guilds.cache.size), inline: true }
      ).setTimestamp();
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }

  if (command === "welcome-image") {
    const url = process.env.WELCOME_BANNER_URL;
    if (!url) return interaction.reply({ content: "No welcome banner is configured. Add WELCOME_BANNER_URL to the host environment.", ephemeral: true });
    return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x8B5CF6).setTitle("💜 CLUTCHWARE WELCOME ARTWORK").setImage(url)] });
  }

  if (command === "invite-info") {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) return interaction.reply({ content: "Manage Server permission is required to view invite usage.", ephemeral: true });
    const invites = await interaction.guild.invites.fetch().catch(() => null);
    if (!invites) return interaction.reply({ content: "I cannot view server invites. Give me the Manage Server permission.", ephemeral: true });
    const active = invites.size;
    const uses = invites.reduce((sum, invite) => sum + (invite.uses || 0), 0);
    return interaction.reply({ ephemeral: true, embeds: [new EmbedBuilder().setColor(0x8B5CF6).setTitle("🔗 CLUTCHWARE INVITE OVERVIEW").addFields({ name: "Active invites", value: String(active), inline: true }, { name: "Total recorded uses", value: String(uses), inline: true }).setFooter({ text: "Discord invite usage visible to the bot" })] });
  }

  if (command === "welcome-preview" || command === "welcome-test") command = "test-welcome";
  if (command === "goodbye-preview" || command === "goodbye-test") command = "test-goodbye";
  if (command !== "test-welcome" && command !== "test-goodbye") return;

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      content: "Only server administrators can use this command.",
      ephemeral: true
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    const member = await interaction.guild.members.fetch(interaction.user.id);

    if (command === "test-welcome") {
      const channel = await getTextChannel(process.env.WELCOME_CHANNEL_ID);
      if (!channel) throw new Error("Welcome channel is invalid or inaccessible.");

      await channel.send({
        content: "🔥 Welcome to ClutchWare, " + member + "! (Preview)",
        embeds: [makeWelcomeEmbed(member, true)],
        allowedMentions: { users: [member.id] }
      });

      await interaction.editReply("✅ ClutchWare welcome preview sent!");
      return;
    }

    const channel = await getTextChannel(process.env.GOODBYE_CHANNEL_ID);
    if (!channel) {
      await interaction.editReply("❌ Set GOODBYE_CHANNEL_ID in your hosting environment and make sure the bot can access that channel.");
      return;
    }

    await channel.send({ embeds: [makeGoodbyeEmbed(member, true)] });
    await interaction.editReply("✅ ClutchWare goodbye preview sent!");
  } catch (error) {
    console.error(command + " failed:", error);
    await interaction.editReply("❌ Couldn't send the preview. Check the channel ID and the bot's channel permissions.");
  }
});

async function start() {
  const rest = new REST({ version: "10" }).setToken(process.env.BOT_TOKEN);

  await client.login(process.env.BOT_TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );

  console.log("✅ CW Welcome Bot commands registered.");
}

start().catch(error => {
  console.error("CW Welcome Bot failed to start:", error);
  process.exit(1);
});


/* CW website bridge */
if(process.env.CW_BRIDGE_SECRET&&process.env.CW_BRIDGE_URL){
 let busy=false;
 async function cwAction(job){const {action,args}=job;if(action==="list")return {welcomeChannel:process.env.WELCOME_CHANNEL_ID,goodbyeChannel:process.env.GOODBYE_CHANNEL_ID||null,banner:process.env.WELCOME_BANNER_URL||null};if(action==="preview"){const guild=await client.guilds.fetch(process.env.GUILD_ID);const c=await guild.channels.fetch(process.env.WELCOME_CHANNEL_ID);if(!c?.isSendable())throw Error("Welcome channel unavailable");const member=await guild.members.fetchMe();await c.send({embeds:[makeWelcomeEmbed(member,true)],allowedMentions:{parse:[]}});return {sent:true}}
 throw Error("Unsupported action");}
 async function cwHeartbeat(){if(busy)return;busy=true;try{
 const base=new URL(process.env.CW_BRIDGE_URL);if(base.protocol!=="https:")return;
 const post=(path,body)=>fetch(new URL(path,base),{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.CW_BRIDGE_SECRET},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
 const response=await post("/api/bots/welcome/heartbeat",{ready:client.isReady(),guild:process.env.GUILD_ID,tag:client.user?.tag||""});
 if(!response.ok){console.warn("[CW Bridge] HTTP "+response.status);return}
 const {job}=await response.json();if(job&&client.isReady()){let result,ok=true;try{result=await cwAction(job)}catch(e){ok=false;result={error:String(e.message).slice(0,300)}}if(JSON.stringify(result||null).length>60000){ok=false;result={error:"Result too large"}}await post("/api/bots/welcome/result",{id:job.id,ok,result});}
 }catch(e){console.warn("[CW Bridge]",e.name)}finally{busy=false}}
 client.once("clientReady",cwHeartbeat);setInterval(cwHeartbeat,15000).unref();
}

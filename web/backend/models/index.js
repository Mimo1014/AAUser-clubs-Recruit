const User = require('./User');
const Club = require('./Club');
const Application = require('./Application');
const Message = require('./Message');

// 定义模型关联关系

// User和Club的关系
User.hasOne(Club, { foreignKey: 'adminUserId', as: 'managedClub' });
Club.belongsTo(User, { foreignKey: 'adminUserId', as: 'admin' });

// User和Application的关系
User.hasMany(Application, { foreignKey: 'userId', as: 'applications' });
Application.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Club和Application的关系
Club.hasMany(Application, { foreignKey: 'clubId', as: 'applications' });
Application.belongsTo(Club, { foreignKey: 'clubId', as: 'club' });

// User和Message的关系
User.hasMany(Message, { foreignKey: 'toUserId', as: 'receivedMessages' });
User.hasMany(Message, { foreignKey: 'fromUserId', as: 'sentMessages' });
Message.belongsTo(User, { foreignKey: 'toUserId', as: 'recipient' });
Message.belongsTo(User, { foreignKey: 'fromUserId', as: 'sender' });

module.exports = {
  User,
  Club,
  Application,
  Message
};






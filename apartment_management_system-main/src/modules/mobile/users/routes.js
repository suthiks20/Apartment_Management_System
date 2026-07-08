const {
  mobileUsersListHandler,
  mobileCreateUserHandler,
  mobileGetUserByIdHandler,
  mobileUpdateUserHandler,
  mobileDeleteUserHandler,
} = require('./controller');
const {
  getMobileUsersList,
  postMobileUser,
  getMobileUserById,
  putMobileUser,
  deleteMobileUser,
} = require('./schema');

module.exports = async fastify => {
  fastify.route({
    method: 'GET',
    url: '',
    schema: getMobileUsersList,
    handler: mobileUsersListHandler(fastify),
  });

  fastify.route({
    method: 'POST',
    url: '',
    schema: postMobileUser,
    handler: mobileCreateUserHandler(fastify),
  });

  fastify.route({
    method: 'GET',
    url: '/:id',
    schema: getMobileUserById,
    handler: mobileGetUserByIdHandler(fastify),
  });

  fastify.route({
    method: 'PUT',
    url: '/:id',
    schema: putMobileUser,
    handler: mobileUpdateUserHandler(fastify),
  });

  fastify.route({
    method: 'DELETE',
    url: '/:id',
    schema: deleteMobileUser,
    handler: mobileDeleteUserHandler(fastify),
  });
};

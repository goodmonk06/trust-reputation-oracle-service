import { FastifyInstance } from 'fastify';
import { memberService } from '../domain/member.service';
import { CreateMemberSchema, UpdateMemberSchema } from '../types/domain';

export async function membersRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/members
   * Create a new member
   */
  fastify.post('/api/members', async (request, reply) => {
    const data = CreateMemberSchema.parse(request.body);
    const member = await memberService.createMember(data);

    return reply.code(201).send({
      success: true,
      member,
    });
  });

  /**
   * GET /api/members
   * List members
   */
  fastify.get<{
    Querystring: {
      status?: string;
      search?: string;
      limit?: string;
      offset?: string;
    };
  }>('/api/members', async (request) => {
    const { status, search, limit, offset } = request.query;

    const result = await memberService.listMembers({
      status,
      search,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });

    return {
      success: true,
      ...result,
    };
  });

  /**
   * GET /api/members/:id
   * Get member by ID
   */
  fastify.get<{
    Params: { id: string };
    Querystring: { includeRelations?: string };
  }>('/api/members/:id', async (request) => {
    const { id } = request.params;
    const includeRelations = request.query.includeRelations === 'true';

    const member = await memberService.getMemberById(id, includeRelations);

    return {
      success: true,
      member,
    };
  });

  /**
   * GET /api/members/:id/stats
   * Get member statistics
   */
  fastify.get<{
    Params: { id: string };
  }>('/api/members/:id/stats', async (request) => {
    const { id } = request.params;
    const result = await memberService.getMemberStats(id);

    return {
      success: true,
      ...result,
    };
  });

  /**
   * GET /api/members/username/:username
   * Get member by username
   */
  fastify.get<{
    Params: { username: string };
  }>('/api/members/username/:username', async (request) => {
    const { username } = request.params;
    const member = await memberService.getMemberByUsername(username);

    return {
      success: true,
      member,
    };
  });

  /**
   * PATCH /api/members/:id
   * Update member
   */
  fastify.patch<{
    Params: { id: string };
  }>('/api/members/:id', async (request) => {
    const { id } = request.params;
    const data = UpdateMemberSchema.parse(request.body);

    const member = await memberService.updateMember(id, data);

    return {
      success: true,
      member,
    };
  });

  /**
   * POST /api/members/:id/deactivate
   * Deactivate member
   */
  fastify.post<{
    Params: { id: string };
  }>('/api/members/:id/deactivate', async (request) => {
    const { id } = request.params;
    const member = await memberService.deactivateMember(id);

    return {
      success: true,
      message: 'Member deactivated successfully',
      member,
    };
  });

  /**
   * POST /api/members/:id/activate
   * Activate member
   */
  fastify.post<{
    Params: { id: string };
  }>('/api/members/:id/activate', async (request) => {
    const { id } = request.params;
    const member = await memberService.activateMember(id);

    return {
      success: true,
      message: 'Member activated successfully',
      member,
    };
  });

  /**
   * POST /api/members/:id/suspend
   * Suspend member
   */
  fastify.post<{
    Params: { id: string };
  }>('/api/members/:id/suspend', async (request) => {
    const { id } = request.params;
    const member = await memberService.suspendMember(id);

    return {
      success: true,
      message: 'Member suspended successfully',
      member,
    };
  });

  /**
   * DELETE /api/members/:id
   * Delete member (soft delete)
   */
  fastify.delete<{
    Params: { id: string };
  }>('/api/members/:id', async (request) => {
    const { id } = request.params;
    await memberService.deleteMember(id);

    return {
      success: true,
      message: 'Member deleted successfully',
    };
  });
}

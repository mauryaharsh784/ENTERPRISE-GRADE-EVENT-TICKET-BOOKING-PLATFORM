import * as ticketService from '../services/ticket.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyTickets = asyncHandler(async (req, res) => {
  const tickets = await ticketService.getMyTickets(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Tickets fetched successfully',
    data: tickets
  });
});

export const getTicketById = asyncHandler(async (req, res) => {
  const data = await ticketService.getTicketWithQr(req.params.id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ticket fetched successfully',
    data
  });
});

export const downloadTicketPdf = asyncHandler(async (req, res) => {
  const { ticket, buffer } = await ticketService.getTicketPdf(req.params.id, req.user);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${ticket.ticketCode}.pdf"`);
  return res.status(200).send(buffer);
});

export const verifyTicket = asyncHandler(async (req, res) => {
  const result = await ticketService.verifyAndRedeemTicket(req.body, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.redeemed ? 'Ticket verified and checked in' : 'Ticket is valid',
    data: result
  });
});

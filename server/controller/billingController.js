import {
  createInvoiceService,
  issueInvoiceService,
  getInvoicesService,
  getInvoiceByIdService,
  createPaymentService,
  getPaymentsService,
  createRefundRequestService,
} from "../services/billingService.js";

// Create invoice
export const createInvoice = async (req, res) => {
  const invoice = await createInvoiceService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
    data: req.validatedBody,
  });

  res.status(201).json({
    success: true,
    message: "Invoice created successfully",
    data: invoice,
  });
};

// Issue invoice
export const issueInvoice = async (req, res) => {
  const invoice = await issueInvoiceService({
    hospitalId: req.hospitalId,
    invoiceId: req.validatedParams.invoiceId,
  });

  res.status(200).json({
    success: true,
    message: "Invoice issued successfully",
    data: invoice,
  });
};

// Get invoices
export const getInvoices = async (req, res) => {
  const result = await getInvoicesService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
    role: req.user.role,
    query: req.validatedQuery,
  });

  res.status(200).json({
    success: true,
    message: "Invoices fetched successfully",
    data: result.invoices,
    pagination: result.pagination,
  });
};

// Get invoice by ID
export const getInvoiceById = async (req, res) => {
  const invoice = await getInvoiceByIdService({
    hospitalId: req.hospitalId,
    invoiceId: req.validatedParams.invoiceId,
    userId: req.user._id,
    role: req.user.role,
  });

  res.status(200).json({
    success: true,
    message: "Invoice fetched successfully",
    data: invoice,
  });
};

// Create payment
export const createPayment = async (req, res) => {
  const payment = await createPaymentService({
    hospitalId: req.hospitalId,
    invoiceId: req.validatedParams.invoiceId,
    userId: req.user._id,
    data: req.validatedBody,
  });

  res.status(201).json({
    success: true,
    message: "Payment recorded successfully",
    data: payment,
  });
};

// Get payments
export const getPayments = async (req, res) => {
  const result = await getPaymentsService({
    hospitalId: req.hospitalId,
    userId: req.user._id,
    role: req.user.role,
    query: req.validatedQuery,
  });

  res.status(200).json({
    success: true,
    message: "Payments fetched successfully",
    data: result.payments,
    pagination: result.pagination,
  });
};

// Create refund request
export const createRefundRequest = async (req, res) => {
  const refund = await createRefundRequestService({
    hospitalId: req.hospitalId,
    paymentId: req.validatedParams.paymentId,
    userId: req.user._id,
    amountPaise: req.validatedBody.amountPaise,
    reason: req.validatedBody.reason,
  });

  res.status(201).json({
    success: true,
    message: "Refund request created successfully",
    data: refund,
  });
};

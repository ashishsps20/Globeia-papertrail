import type { NextFunction, Request, Response } from 'express'
import type { ActionLocals, TrackingLocals } from '../types/requests.ts'
import { HttpError, trackingNotFound } from '../utils/http-error.ts'
import { actionBody } from '../validators/orderValidator.ts'
import { trackingBody } from '../validators/trackingValidator.ts'

export function validateAction(request: Request, response: Response<unknown, ActionLocals>, next: NextFunction) {
  const parsed = actionBody.safeParse(request.body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const message = issue.code === 'too_small' && (issue.path[0] === 'operator' || issue.path[0] === 'reason')
      ? issue.message : 'Send a valid action, operator, version and a reason for a hold.'
    throw new HttpError(400, message)
  }
  response.locals.orderAction = parsed.data
  next()
}

export function validateTracking(request: Request, response: Response<unknown, TrackingLocals>, next: NextFunction) {
  const parsed = trackingBody.safeParse(request.body)
  if (!parsed.success) throw trackingNotFound()
  response.locals.trackingLookup = parsed.data
  next()
}

/**
 * Unit Tests for Automation Service
 * Task 908: Build Workflow Automation Engine
 */

import automationService from '../../src/services/automationService.js'

describe('AutomationService', () => {
  describe('createWorkflow', () => {
    it('should create a workflow with valid data', async () => {
      const workflowData = {
        name: 'Test Workflow',
        description: 'Test workflow description',
        triggerType: 'schedule',
        actions: [
          { type: 'update_price', config: { percentage: 10 } }
        ]
      }

      // Mock implementation
      const result = await automationService.createWorkflow(workflowData)
      
      expect(result).toBeDefined()
      expect(result.name).toBe('Test Workflow')
      expect(result.status).toBe('active')
    })

    it('should throw error with missing required fields', async () => {
      const invalidData = {
        description: 'Missing name'
      }

      await expect(automationService.createWorkflow(invalidData))
        .rejects
        .toThrow()
    })
  })

  describe('getWorkflows', () => {
    it('should retrieve all workflows', async () => {
      const workflows = await automationService.getWorkflows()
      
      expect(Array.isArray(workflows)).toBe(true)
    })

    it('should filter workflows by status', async () => {
      const workflows = await automationService.getWorkflows({ status: 'active' })
      
      expect(Array.isArray(workflows)).toBe(true)
      workflows.forEach(w => {
        expect(w.status).toBe('active')
      })
    })
  })

  describe('getWorkflow', () => {
    it('should retrieve workflow by ID', async () => {
      const workflow = await automationService.getWorkflow(1)
      
      expect(workflow).toBeDefined()
      expect(workflow.id).toBe(1)
    })

    it('should throw error for non-existent workflow', async () => {
      await expect(automationService.getWorkflow(99999))
        .rejects
        .toThrow('Workflow not found')
    })
  })

  describe('updateWorkflow', () => {
    it('should update workflow with valid data', async () => {
      const updates = {
        name: 'Updated Workflow',
        status: 'inactive'
      }

      const result = await automationService.updateWorkflow(1, updates)
      
      expect(result.name).toBe('Updated Workflow')
      expect(result.status).toBe('inactive')
    })
  })

  describe('deleteWorkflow', () => {
    it('should delete workflow', async () => {
      const result = await automationService.deleteWorkflow(1)
      
      expect(result.success).toBe(true)
    })
  })

  describe('executeWorkflow', () => {
    it('should execute workflow successfully', async () => {
      const result = await automationService.executeWorkflow(1)
      
      expect(result).toBeDefined()
      expect(result.status).toBe('completed')
    })

    it('should handle workflow execution errors', async () => {
      await expect(automationService.executeWorkflow(99999))
        .rejects
        .toThrow()
    })
  })

  describe('getWorkflowStats', () => {
    it('should retrieve workflow statistics', async () => {
      const stats = await automationService.getWorkflowStats(1)
      
      expect(stats).toBeDefined()
      expect(stats.total_executions).toBeDefined()
      expect(stats.successful).toBeDefined()
      expect(stats.failed).toBeDefined()
    })
  })
})

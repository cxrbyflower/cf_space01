<template>
  <div class="app-container">
    <h1>文件上传下载系统</h1>
    
    <!-- 文件上传区域 -->
    <el-card class="upload-card">
      <template #header>
        <div class="card-header">
          <span>文件上传</span>
        </div>
      </template>
      
      <el-form :model="uploadForm" label-width="120px" :rules="uploadRules" ref="uploadForm">
        <el-form-item label="项目编号" prop="projectId">
          <el-input v-model="uploadForm.projectId" placeholder="请输入项目编号" />
        </el-form-item>
        
        <el-form-item label="报关单号" prop="customsNo">
          <el-input v-model="uploadForm.customsNo" placeholder="请输入报关单号" />
        </el-form-item>
        
        <el-form-item label="报关日期" prop="customsDate">
          <el-date-picker
            v-model="uploadForm.customsDate"
            type="date"
            placeholder="选择报关日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        
        <el-form-item label="项目名称" prop="projectName">
          <el-input v-model="uploadForm.projectName" placeholder="请输入项目名称" />
        </el-form-item>
        
        <el-form-item label="商品名称" prop="commodityName">
          <el-input v-model="uploadForm.commodityName" placeholder="请输入商品名称" />
        </el-form-item>
        
        <el-form-item label="数量" prop="quantity">
          <el-input v-model.number="uploadForm.quantity" placeholder="请输入数量" type="number" />
        </el-form-item>
        
        <el-form-item label="单位" prop="unit">
          <el-input v-model="uploadForm.unit" placeholder="请输入单位" />
        </el-form-item>
        
        <el-form-item label="单价" prop="unitPrice">
          <el-input v-model.number="uploadForm.unitPrice" placeholder="请输入单价" type="number" />
        </el-form-item>
        
        <el-form-item label="金额" prop="amount">
          <el-input v-model.number="uploadForm.amount" placeholder="请输入金额" type="number" />
        </el-form-item>
        
        <el-form-item label="净重" prop="netWeight">
          <el-input v-model.number="uploadForm.netWeight" placeholder="请输入净重" type="number" />
        </el-form-item>
        
        <el-form-item label="备注" prop="remarks">
          <el-input v-model="uploadForm.remarks" placeholder="请输入备注" type="textarea" />
        </el-form-item>
        
        <!-- CSV文件导入 -->
        <el-form-item label="CSV导入">
          <el-upload
            ref="csvUpload"
            :auto-upload="false"
            :multiple="false"
            :on-change="handleCsvChange"
            accept=".csv,.xls,.xlsx"
            class="upload-demo"
          >
            <el-button type="info">选择文件</el-button>
            <template #tip>
              <div class="el-upload__tip">
                支持CSV、Excel文件导入，系统将自动填充表单
              </div>
            </template>
          </el-upload>
          <el-button type="info" size="small" @click="importCsv" :disabled="!csvFile">
            导入文件数据
          </el-button>
        </el-form-item>
        
        <el-form-item label="附件上传" prop="files">
          <el-upload
            ref="upload"
            :auto-upload="false"
            :multiple="true"
            :on-change="handleFileChange"
            :file-list="fileList"
            class="upload-demo"
          >
            <el-button type="primary">点击选择文件</el-button>
            <template #tip>
              <div class="el-upload__tip">
                支持多选文件上传
              </div>
            </template>
          </el-upload>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="submitUpload" :loading="uploading">
            上传文件
          </el-button>
          <el-button @click="resetUpload">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <!-- 文件列表和筛选区域 -->
    <el-card class="file-list-card" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>文件列表</span>
          <div>
            <el-button type="primary" @click="batchDownload" :disabled="selectedRows.length === 0">
              批量下载
            </el-button>
            <el-button type="success" @click="exportToCsv">
            导出Excel
          </el-button>
          </div>
        </div>
      </template>
      
      <!-- 筛选条件 -->
      <el-form :model="filterForm" label-width="120px" class="filter-form">
        <el-form-item label="项目名称">
          <el-input v-model="filterForm.projectName" placeholder="请输入项目名称" @input="handleFilter" />
        </el-form-item>
        <el-form-item label="项目编号">
          <el-input v-model="filterForm.projectId" placeholder="请输入项目编号" @input="handleFilter" />
        </el-form-item>
        <el-form-item label="报关单号">
          <el-input v-model="filterForm.customsNo" placeholder="请输入报关单号" @input="handleFilter" />
        </el-form-item>
        <el-form-item label="报关日期">
          <el-date-picker
            v-model="filterForm.customsDate"
            type="date"
            placeholder="选择报关日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            @change="handleFilter"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleFilter">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-form-item>
      </el-form>
      
      <!-- 文件列表 -->
      <el-table :data="filteredFiles" style="width: 100%" v-loading="loading" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" />
        <el-table-column type="index" label="序号" width="80" />
        <el-table-column prop="projectId" label="项目编号" width="150" />
        <el-table-column prop="customsNo" label="报关单号" width="180" />
        <el-table-column prop="customsDate" label="报关日期" width="120" />
        <el-table-column prop="projectName" label="项目名称" width="180" />
        <el-table-column prop="commodityName" label="商品名称" width="150" />
        <el-table-column prop="quantity" label="数量" width="100" />
        <el-table-column prop="unit" label="单位" width="80" />
        <el-table-column prop="unitPrice" label="单价" width="100" />
        <el-table-column prop="amount" label="金额" width="100" />
        <el-table-column prop="netWeight" label="净重" width="100" />
        <el-table-column prop="remarks" label="备注" show-overflow-tooltip />
        <el-table-column prop="originalName" label="附件名称" width="180" show-overflow-tooltip />
        <el-table-column label="操作" width="180">
          <template #default="scope">
            <el-button type="primary" size="small" @click="downloadFile(scope.row.id)">
              下载
            </el-button>
            <el-button type="success" size="small" @click="appendAttachment(scope.row.id)">
              追加附件
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="pagination" v-if="total > 0">
        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="currentPage"
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
        />
      </div>
    </el-card>
    <!-- 追加附件弹窗 -->
    <el-dialog
      v-model="appendDialogVisible"
      title="追加附件"
      width="500px"
    >
      <el-form :model="appendForm" label-width="80px">
        <el-form-item label="选择文件">
          <el-upload
            v-model:file-list="appendForm.files"
            action=""
            :auto-upload="false"
            :multiple="true"
            accept="*"
          >
            <el-button type="primary">选择文件</el-button>
            <template #tip>
              <div class="el-upload__tip">
                请选择要追加的附件文件
              </div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="appendDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitAppendAttachment">确定追加</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import axios from 'axios'
import * as XLSX from 'xlsx'

export default {
  name: 'App',
  data() {
    return {
      // 上传表单相关
      uploadForm: {
        projectId: '',
        customsNo: '',
        customsDate: '',
        projectName: '',
        commodityName: '',
        quantity: 0,
        unit: '',
        unitPrice: 0,
        amount: 0,
        netWeight: 0,
        remarks: ''
      },
      uploadRules: {
        projectName: [{ required: true, message: '请输入项目名称', trigger: 'blur' }]
      },
      fileList: [],
      uploading: false,
      
      // CSV导入相关
      csvFile: null,
      
      // 筛选条件
      filterForm: {
        projectName: '',
        projectId: '',
        customsNo: '',
        customsDate: ''
      },
      
      // 文件列表相关
      files: [],
      filteredFiles: [],
      selectedRows: [],
      loading: false,
      currentPage: 1,
      pageSize: 10,
      total: 0,
      
      // 追加附件相关
      appendDialogVisible: false,
      appendForm: {
        parentId: '',
        files: []
      }
    }
  },
  mounted() {
    this.getFileList()
  },
  methods: {
    // 文件上传相关方法
    handleFileChange(file, fileList) {
      this.fileList = fileList
    },
    
    // 处理CSV文件选择
    handleCsvChange(file) {
      this.csvFile = file
    },
    
    // 导入CSV数据
    importCsv() {
      if (!this.csvFile) {
        this.$message.error('请先选择文件')
        return
      }
      
      const file = this.csvFile.raw
      const fileName = file.name
      const fileExtension = fileName.split('.').pop().toLowerCase()
      
      if (fileExtension === 'csv') {
        // 处理CSV文件
        const reader = new FileReader()
        reader.onload = (e) => {
          try {
            const csvContent = e.target.result
            this.processCsvData(csvContent)
          } catch (error) {
            this.$message.error('CSV文件格式错误，请检查文件内容')
            console.error('CSV解析错误:', error)
          }
        }
        
        reader.onerror = () => {
          this.$message.error('读取文件失败')
        }
        
        reader.readAsText(file, 'UTF-8')
      } else if (fileExtension === 'xls' || fileExtension === 'xlsx') {
        // 处理Excel文件
        const reader = new FileReader()
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result)
            const workbook = XLSX.read(data, { type: 'array' })
            
            // 取第一个工作表
            const firstSheetName = workbook.SheetNames[0]
            const worksheet = workbook.Sheets[firstSheetName]
            
            // 转换为JSON
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
            
            if (jsonData.length === 0) {
              this.$message.error('Excel文件为空')
              return
            }
            
            // 提取标题行和数据行
            const headers = jsonData[0].map(header => String(header).trim())
            const dataRow = jsonData[1].map(value => String(value).trim())
            
            if (dataRow.length === 0) {
              this.$message.error('Excel文件无数据行')
              return
            }
            
            this.fillFormData(headers, dataRow)
          } catch (error) {
            this.$message.error('Excel文件格式错误，请检查文件内容')
            console.error('Excel解析错误:', error)
          }
        }
        
        reader.onerror = () => {
          this.$message.error('读取文件失败')
        }
        
        reader.readAsArrayBuffer(file)
      } else {
        this.$message.error('不支持的文件格式，请选择CSV或Excel文件')
      }
    },
    
    // 处理CSV数据
    processCsvData(csvContent) {
      const lines = csvContent.split('\n').filter(line => line.trim())
      
      if (lines.length === 0) {
        this.$message.error('文件为空')
        return
      }
      
      // 假设CSV文件第一行为标题行
      const headers = lines[0].split(',').map(header => header.trim())
      const dataRow = lines[1].split(',').map(value => value.trim())
      
      if (dataRow.length === 0) {
        this.$message.error('文件无数据行')
        return
      }
      
      this.fillFormData(headers, dataRow)
    },
    
    // 填充表单数据
    fillFormData(headers, dataRow) {
      // 创建标题到索引的映射
      const headerMap = {}
      headers.forEach((header, index) => {
        headerMap[header] = index
      })
      
      // 填充表单数据（按照用户要求的字段顺序）
      const fieldOrder = ['项目编号', '报关单号', '报关日期', '项目名称', '商品名称', '数量', '单位', '单价', '金额', '净重', '备注']
      const formFields = ['projectId', 'customsNo', 'customsDate', 'projectName', 'commodityName', 'quantity', 'unit', 'unitPrice', 'amount', 'netWeight', 'remarks']
      
      fieldOrder.forEach((fieldName, index) => {
        const formField = formFields[index]
        if (headerMap[fieldName] !== undefined) {
          const value = dataRow[headerMap[fieldName]]
          if (formField === 'quantity' || formField === 'unitPrice' || formField === 'amount' || formField === 'netWeight') {
            this.uploadForm[formField] = parseFloat(value) || 0
          } else if (formField === 'customsDate') {
            // 处理日期格式
            this.uploadForm[formField] = value
          } else {
            this.uploadForm[formField] = value
          }
        }
      })
      
      this.$message.success('文件数据导入成功')
    },
    
    submitUpload() {
      this.$refs.uploadForm.validate((valid) => {
        if (valid) {
          if (this.fileList.length === 0) {
            this.$message.error('请选择文件')
            return
          }
          
          const formData = new FormData()
          this.fileList.forEach(file => {
            formData.append('files', file.raw)
          })
          formData.append('projectName', this.uploadForm.projectName)
          formData.append('projectId', this.uploadForm.projectId)
          formData.append('customsNo', this.uploadForm.customsNo)
          formData.append('customsDate', this.uploadForm.customsDate)
          formData.append('commodityName', this.uploadForm.commodityName)
          formData.append('quantity', this.uploadForm.quantity)
          formData.append('unit', this.uploadForm.unit)
          formData.append('unitPrice', this.uploadForm.unitPrice)
          formData.append('amount', this.uploadForm.amount)
          formData.append('netWeight', this.uploadForm.netWeight)
          formData.append('remarks', this.uploadForm.remarks)
          
          this.uploading = true
          
          axios.post('/api/upload', formData)
          .then(response => {
            this.$message.success('文件上传成功')
            this.resetUpload()
            this.getFileList()
          }).catch(error => {
            this.$message.error('文件上传失败')
            console.error(error)
          }).finally(() => {
            this.uploading = false
          })
        } else {
          this.$message.error('请填写必填字段')
          return false
        }
      })
    },
    
    resetUpload() {
      this.fileList = []
      this.uploadForm = {
        projectId: '',
        customsNo: '',
        customsDate: '',
        projectName: '',
        commodityName: '',
        quantity: '',
        unit: '',
        unitPrice: '',
        amount: '',
        netWeight: '',
        remarks: ''
      }
      this.$refs.uploadForm.resetFields()
    },
    
    // 文件列表相关方法
    getFileList() {
      this.loading = true
      
      axios.get('/api/files', {
        params: {
          projectName: this.filterForm.projectName,
          projectId: this.filterForm.projectId,
          customsNo: this.filterForm.customsNo,
          customsDate: this.filterForm.customsDate,
          page: this.currentPage,
          pageSize: this.pageSize
        }
      }).then(response => {
        this.files = response.data.files
        this.filteredFiles = response.data.files
        this.total = response.data.total
      }).catch(error => {
        this.$message.error('获取文件列表失败')
        console.error(error)
      }).finally(() => {
        this.loading = false
      })
    },
    
    // 筛选相关方法
    handleFilter() {
      this.currentPage = 1
      this.getFileList()
    },
    
    resetFilter() {
      this.filterForm = {
        projectName: '',
        projectId: '',
        customsNo: '',
        customsDate: ''
      }
      this.currentPage = 1
      this.getFileList()
    },
    
    // 分页相关方法
    handleSizeChange(size) {
      this.pageSize = size
      this.getFileList()
    },
    
    handleCurrentChange(current) {
      this.currentPage = current
      this.getFileList()
    },
    
    // 下载文件
    downloadFile(id) {
      window.open(`/api/download/${id}`)
    },
    
    // 批量下载文件
    batchDownload() {
      if (this.selectedRows.length === 0) {
        this.$message.warning('请先选择要下载的文件')
        return
      }
      
      // 构建批量下载URL，包含选中文件的ID
      const ids = this.selectedRows.map(row => row.id).join(',')
      const downloadUrl = `/api/download/batch?ids=${ids}`
      window.open(downloadUrl)
    },
    
    // 追加附件
    appendAttachment(parentId) {
      this.appendForm.parentId = parentId
      this.appendForm.files = []
      this.appendDialogVisible = true
    },
    
    // 提交追加附件
    submitAppendAttachment() {
      if (this.appendForm.files.length === 0) {
        this.$message.error('请选择要追加的文件')
        return
      }
      
      const formData = new FormData()
      formData.append('parentId', this.appendForm.parentId)
      
      // 添加文件
      this.appendForm.files.forEach(file => {
        formData.append('files', file.raw)
      })
      
      this.loading = true
      
      axios.post('/api/append-attachment', formData)
        .then(response => {
          this.$message.success('附件追加成功')
          this.appendDialogVisible = false
          this.getFileList()
        })
        .catch(error => {
          this.$message.error('附件追加失败')
          console.error(error)
        })
        .finally(() => {
          this.loading = false
        })
    },
    
    // 导出CSV
    exportToCsv() {
      if (this.selectedRows.length > 0) {
        // 导出选中的行
        this.exportSelectedRows()
      } else {
        // 导出所有符合筛选条件的行
        this.exportAllRows()
      }
    },
    
    // 处理行选择
    handleSelectionChange(selection) {
      this.selectedRows = selection
    },
    
    // 导出选中的行
    exportSelectedRows() {
      if (this.selectedRows.length === 0) {
        this.$message.warning('请先选择要导出的行')
        return
      }
      
      // 构建导出URL，包含选中行的ID
      const ids = this.selectedRows.map(row => row.id).join(',')
      const exportUrl = `/api/export/csv?ids=${ids}`
      window.open(exportUrl)
    },
    
    // 导出所有符合筛选条件的行
    exportAllRows() {
      // 构建导出URL，包含当前的筛选条件
      const params = new URLSearchParams()
      if (this.filterForm.projectName) {
        params.append('projectName', this.filterForm.projectName)
      }
      if (this.filterForm.customsDate) {
        params.append('customsDate', this.filterForm.customsDate)
      }
      
      const exportUrl = `/api/export/csv?${params.toString()}`
      window.open(exportUrl)
    },
    
    // 格式化文件大小
    formatFileSize(bytes) {
      if (bytes === 0) return '0 B'
      const k = 1024
      const sizes = ['B', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }
  }
}
</script>

<style>
.app-container {
  max-width: 1400px;
  margin: 20px auto;
  padding: 0 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-form {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  text-align: right;
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 30px;
}
</style>